// "Your Toilet Doesn't Push. It Sucks." (shorts/toilet-siphon): voxel game diorama.
// One world: a giant cutaway toilet on a tiled bathroom floor, sliced down the middle so we see inside the white
// ceramic: the tank (water, flapper, handle), the bowl, the S-shaped trapway with its hump, the drain through the floor
// and a sewer pipe below. Water is drawn as translucent voxel cells, precomputed and sorted so a water level is just an
// instance count: bowl + tank by height, trapway by distance along the pipe. A rubber duck gets slurped (twice) and
// drops back in at the end for the loop. Sewer stink rises from below and is blocked by the water plug.
// HUD: a SIPHON status chip.
'use strict';

(() => {
  const B = v3(0, 0, 0);
  const T = {}, O = {};
  const C = { cer: 0xf6f8fc, cer2: 0xe6eaf2, cut: 0xdfe6f0, inner: 0xb8c4d8, water: 0x3aa8ff, tile: 0x3a7a8a, tile2: 0x2e6a7a, pipe: 0x8a93a8, pipe2: 0x6a7388, duck: 0xffd23f };
  const yIn = (x) => 10 + ((x - 5) / 9.5) ** 2 * 13;                    // bowl inner surface
  const inBowl = (x, y, z) => x >= -4 && x <= 14 && y > yIn(x) && y <= 23 && (z / 5.2) ** 2 + ((x - 5) / 10.5) ** 2 <= 1;
  const TRAP = [[2, 9.5], [-1, 6.5], [-5, 7], [-7, 10.5], [-8, 14.5], [-8.5, 18], [-10, 19.5], [-12, 18], [-13, 14], [-13.5, 9], [-13.5, 3], [-13.5, -4], [-13.5, -12]];
  const TR = 2.6, WEIR_U = 0.47;
  let curve, trapCells = [];

  function buildToilet() {
    const w = world('bath', new THREE.Group());
    curve = new THREE.CatmullRomCurve3(TRAP.map(([x, y]) => v3(x, y, 0)));
    const pts = curve.getSpacedPoints(400);
    const nearTrap = (x, y) => { let best = 1e9, bu = 0; for (let i = 0; i < pts.length; i += 2) { const d = Math.hypot(pts[i].x - x, pts[i].y - y); if (d < best) { best = d; bu = i / 400; } } return [best, bu]; };
    const v = new Vox();
    // floor (cut), tiles on top, sewer pipe under it
    for (let x = -44; x <= 34; x++) for (let z = -24; z <= 12; z++) for (let y = -6; y <= -1; y++) v.set(x, y, z, y === -1 ? ((Math.floor(x / 3) + Math.floor(z / 3)) % 2 ? C.tile : C.tile2) : z === 12 ? 0x8a7a6a : 0x9a8a7a);
    for (let x = -44; x <= 34; x++) for (let y = -22; y <= -8; y++) for (let z = -6; z <= 0; z++) { const r = Math.hypot(y + 15, z); if (r <= 6 && r > 4.6) v.set(x, y, z, hash(x + y) < 0.5 ? C.pipe : C.pipe2); }
    // back wall with a towel + mirror
    for (let x = -44; x <= 34; x++) for (let y = 0; y <= 60; y++) v.set(x, y, -24, y < 20 ? ((x + y) % 2 ? 0x24405e : 0x2a4a6a) : y === 20 ? 0xe3b54a : 0x31557a);
    v.box(16, 30, -23, 28, 46, -23, 0xc8d8e8); v.box(17, 31, -22, 27, 45, -22, 0xa8d0f0, 0.5); v.box(-40, 22, -23, -32, 34, -22, 0xff7fae); v.box(-41, 34, -23, -31, 34, -21, 0x9aa3b8);
    // ceramic body: base + bowl + tank, back half only (cut face at z = 0)
    for (let x = -28; x <= 18; x++) for (let y = -12; y <= 47; y++) for (let z = -7; z <= 0; z++) {
      const base = x >= -17 && x <= 9 && y >= 0 && y <= (x < -5 ? 24 : 20);
      const bowlShell = x >= -6 && x <= 16 && y >= yIn(x) - 2.5 && y <= 24 && (z / 7.2) ** 2 + ((x - 5) / 12.2) ** 2 <= 1;
      const tank = x >= -27 && x <= -8 && y >= 26 && y <= 46 && z >= -6;
      if (!(base || bowlShell || tank)) continue;
      const [d, u] = nearTrap(x, y);
      const tube = d < TR && z > -TR - 0.2 && y > -12;
      if (tube) continue;
      if (inBowl(x, y, z)) continue;
      const tankIn = x >= -26 && x <= -9 && y >= 27 && y <= 45 && z >= -5;
      if (tankIn) continue;
      const nearCav = (d < TR + 1.2 && z > -TR - 1.2) || inBowl(x, y + 1, z) || inBowl(x + 1, y, z) || inBowl(x - 1, y, z);
      v.set(x, y, z, z === 0 ? (nearCav ? C.inner : C.cut) : nearCav ? C.inner : hash(x * 3 + y * 5 + z) < 0.5 ? C.cer : C.cer2);
      void u;
    }
    // drain pipe through the floor into the sewer
    for (let y = -12; y <= 0; y++) for (let x = -17; x <= -10; x++) for (let z = -4; z <= 0; z++) { const r = Math.hypot(x + 13.5, z); if (r > TR && r <= TR + 1.3) v.set(x, y, z, y > -6 ? 0xd8dce4 : C.pipe); else if (r <= TR) v.del(x, y, z); }
    // seat + raised lid, tank lid, handle
    v.box(-7, 24, -7, 17, 25, 0, (x, y) => (y === 25 ? 0xffffff : 0xeef2f8)); v.box(-4, 24, -4, 14, 25, 0, null);
    for (let x = -4; x <= 14; x++) for (let z = -4; z <= 0; z++) if ((z / 4.8) ** 2 + ((x - 5) / 9.8) ** 2 <= 1) { v.del(x, 24, z); v.del(x, 25, z); }
    v.box(-8, 26, -7, -7, 44, 0, 0xffffff); v.box(-28, 47, -7, -7, 48, 0, 0xffffff);
    v.box(-7, 43, 0, -5, 44, 1, 0xc8ccd8);
    // flush channel from the tank down to the rim (a gap in the back of the bowl)
    w.add(voxMesh(v, { rough: 0.35 }));
    // flapper (hinged) + handle lever
    const fv = new Vox(); fv.box(0, 0, -2, 4, 0, 2, 0xd83a3a); fv.box(0, 1, -1, 1, 1, 1, 0xb82a2a);
    O.flap = new THREE.Group(); O.flap.add(voxMesh(fv)); O.flap.position.set(-18, 27, -2); w.add(O.flap);
    const hv = new Vox(); hv.box(0, 0, 0, 5, 0, 0, 0xc8ccd8); O.handle = new THREE.Group(); O.handle.add(voxMesh(hv)); O.handle.position.set(-6, 43.5, 1); w.add(O.handle);
    O.chain = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1, 0.25), new THREE.MeshStandardMaterial({ color: 0x8a93a8, metalness: 0.6 })); w.add(O.chain);
    // water cells
    const cube = new Vox(); cube.set(0, 0, 0, C.water, 0);
    const mk = (cells) => { const m = voxInstanced(cube, Math.max(1, cells.length), { noAO: true, transparent: true, opacity: 0.62, rough: 0.15 }); cells.forEach((c, i) => m.userData.put(i, [c[0], c[1], c[2]], [0, 0, 0], 1.001)); m.userData.count(0); w.add(m); VX.noDepth.push(m); return m; };
    const bowl = [], tank = [];
    for (let x = -4; x <= 14; x++) for (let y = 7; y <= 23; y++) for (let z = -5; z <= 0; z++) if (inBowl(x, y, z)) bowl.push([x, y, z]);
    // the bowl's throat down to the trap inlet counts as bowl
    for (let x = -26; x <= -9; x++) for (let y = 27; y <= 45; y++) for (let z = -5; z <= 0; z++) tank.push([x, y, z]);
    bowl.sort((a, b) => a[1] - b[1]); tank.sort((a, b) => a[1] - b[1]);
    for (let x = -20; x <= 6; x++) for (let y = -12; y <= 23; y++) for (let z = -2; z <= 0; z++) { const [d, u] = nearTrap(x, y); if (d < TR - 0.4 && !inBowl(x, y, z)) trapCells.push([x, y, z, u]); }
    const tin = trapCells.filter((c) => c[3] < WEIR_U && c[1] <= 17).sort((a, b) => a[1] - b[1]);
    const tout = trapCells.filter((c) => c[3] >= WEIR_U - 0.04);
    const toutF = [...tout].sort((a, b) => a[3] - b[3]), toutD = [...tout].sort((a, b) => b[3] - a[3]);
    O.bowl = { m: mk(bowl), ys: bowl.map((c) => c[1]) }; O.tank = { m: mk(tank), ys: tank.map((c) => c[1]) };
    O.tin = { m: mk(tin), ys: tin.map((c) => c[1]) }; O.toutF = { m: mk(toutF), n: toutF.length }; O.toutD = { m: mk(toutD), n: toutD.length };
    // duck
    const dv = new Vox(); dv.sphere(0, 0, 0, 3, C.duck, 0, 0.75); dv.sphere(2, 3, 0, 2, C.duck); dv.box(4, 2, -1, 5, 2, 1, 0xff8a20); dv.set(3, 4, 2, 0x15121c); dv.set(3, 4, -2, 0x15121c); dv.box(-4, 1, -1, -3, 2, 1, C.duck);
    O.duck = voxMesh(dv, { size: 0.55 }); w.add(O.duck);
    O.rim = vxParticles(w, 120, 0x9fdcff, 1.3, 0.5);
    O.flow = vxParticles(w, 160, 0xdff6ff, 1.8, 0.5);
    O.swirl = vxParticles(w, 60, 0xdff6ff, 1.6, 0.4);
    O.bubbles = vxParticles(w, 40, 0xffffff, 1.6, 0.6);
    O.stink = vxParticles(w, 70, 0x8ad84a, 1.3, 0.9); tintParticles(O.stink, [0x8ad84a, 0x6ab83a, 0xa8e05f]);
    O.splash = vxParticles(w, 40, 0xbfe8ff, 1.6, 0.5);
  }

  // flush cycles (hook = fast demo, then the explained one)
  const cyc = (t) => (t < T.hidden - 0.05
    ? { flush: 0.1, rimA: 0.2, rimB: 0.6, overA: 0.45, overB: 0.95, sipA: 0.95, sipB: 2.4, airA: 2.45, airB: 2.85, refA: 2.9, refB: 3.75, duckA: 1.0, duckB: 2.2 }
    : { flush: T.flush, rimA: T.dumps, rimB: T.once + 0.3, overA: T.climbs, overB: T.side, sipA: T.pulls - 0.3, sipB: T.siphon, airA: T.air, airB: T.stops, refA: T.stops + 0.2, refB: T.mistake, duckA: T.pulls, duckB: T.straw + 0.2 });
  function state(t) {
    const c = cyc(t);
    return {
      c,
      tank: 45 - 17 * rise(t, c.flush, c.rimB + 0.4) + 17 * rise(t, c.refA, c.refB + 5),
      bowl: 16.5 + 5 * rise(t, c.rimA, c.overA) - 13.5 * rise(t, c.sipA, c.sipB) + 8.5 * rise(t, c.refA, c.refB),
      outF: rise(t, c.overA + 0.1, c.overB), outD: rise(t, c.airA, c.airB),
      tin: 1 - 0.6 * rise(t, c.airA - 0.2, c.airB) + 0.6 * rise(t, c.refA, c.refB),
      flow: rise(t, c.overB - 0.3, c.overB) * fall(t, c.airA, c.airA + 0.4),
      rim: (t > c.rimA - 0.1 && t < c.sipA + 0.6) || (t > c.refA && t < c.refB) ? 1 : 0,
      siphon: t > c.overB - 0.1 && t < c.airA + 0.2,
    };
  }
  const setLevel = (W, lvl) => { let n = 0; while (n < W.ys.length && W.ys[n] <= lvl) n++; W.m.userData.count(n); };
  function animToilet(t) {
    const s = state(t), c = s.c;
    setLevel(O.tank, s.tank); setLevel(O.bowl, s.bowl); setLevel(O.tin, lerp(4, 17, s.tin));
    if (t < c.airA) { O.toutF.m.userData.count(Math.round(O.toutF.n * s.outF)); O.toutD.m.userData.count(0); }
    else { O.toutF.m.userData.count(0); O.toutD.m.userData.count(Math.round(O.toutD.n * (1 - s.outD))); }
    O.flap.rotation.z = rise(t, c.flush, c.flush + 0.2) * fall(t, c.rimB, c.rimB + 0.4) * 1.1;
    O.handle.rotation.z = -rise(t, c.flush - 0.1, c.flush + 0.05) * fall(t, c.flush + 0.4, c.flush + 0.7) * 0.6;
    const ca = v3(-15.5, 27.5 + O.flap.rotation.z * 3, -1), cb = v3(-6.5, 43, -1); O.chain.position.copy(ca).add(cb).multiplyScalar(0.5); O.chain.lookAt(cb); O.chain.rotateX(Math.PI / 2); O.chain.scale.set(1, ca.distanceTo(cb), 1);
    // water pouring in from under the rim
    if (s.rim) { for (let i = 0; i < 120; i++) { const u = (t * 1.8 + H1(i, 1)) % 1, side = i % 2 ? 1 : -1, x0 = side > 0 ? 13 : -3; O.rim.userData.put(i, [lerp(x0, 5 + side * 2, u), 22.5 - u * u * Math.max(1, 22.5 - s.bowl), -1 - H1(i, 2) * 3.5], [0, 0, 0], 0.9); } O.rim.userData.count(120); } else O.rim.userData.count(0);
    // the siphon: water racing through the trapway; a swirl in the draining bowl
    if (s.flow > 0.02) { for (let i = 0; i < 160; i++) { const u = (t * (0.9 + H1(i, 2) * 0.5) + H1(i, 1)) % 1, p = curve.getPoint(u); O.flow.userData.put(i, [p.x + (H1(i, 3) - 0.5) * 2.2, p.y + (H1(i, 4) - 0.5) * 2.2, -0.6 - H1(i, 5)], [0, 0, 0], 0.8 * s.flow); } O.flow.userData.count(160); } else O.flow.userData.count(0);
    if (s.siphon && s.bowl > 9) { for (let i = 0; i < 60; i++) { const a = H1(i, 1) * TAU + t * 5, r = 1 + H1(i, 2) * 7; O.swirl.userData.put(i, [5 + Math.cos(a) * r, s.bowl + 0.3, -2 + Math.sin(a) * r * 0.4], [0, 0, 0], 0.7); } O.swirl.userData.count(60); } else O.swirl.userData.count(0);
    // gurgle: air bubbles rush back through the trap
    if (t > c.airA - 0.1 && t < c.airB + 0.3) { for (let i = 0; i < 40; i++) { const u = clamp(1 - ((t * 1.2 + H1(i, 1)) % 1) * 0.6), p = curve.getPoint(lerp(0.1, 0.62, u)); O.bubbles.userData.put(i, [p.x + (H1(i, 3) - 0.5) * 2, p.y + (H1(i, 4) - 0.5) * 2, -0.5], [0, 0, 0], 0.6 + H1(i, 5)); } O.bubbles.userData.count(40); } else O.bubbles.userData.count(0);
    // sewer stink rises up the drain and stops at the water plug
    const sk = rise(t, T.plug - 0.6, T.plug) * fall(t, T.so - 0.2, T.so + 0.2);
    if (sk > 0.02) { for (let i = 0; i < 70; i++) { const u = (t * 0.35 + H1(i, 1)) % 1, uu = lerp(1.0, 0.6, u), p = curve.getPoint(uu); const stop = uu < 0.64; O.stink.userData.put(i, [p.x + (H1(i, 2) - 0.5) * 3 + (stop ? Math.sin(t * 6 + i) : 0), p.y + (stop ? Math.sin(t * 4 + i) * 0.6 : 0), -0.4], [t + i, i, 0], 0.7 + 0.5 * Math.sin(u * Math.PI)); } O.stink.userData.count(Math.round(70 * sk)); } else O.stink.userData.count(0);
    // duck: floats, gets slurped down the trap, drops back in later
    let dp = null, rot = 0;
    const A = cyc(0), Bc = cyc(T.hidden + 1), drops = [T.when - 0.45, T.so - 0.1];
    const floatP = () => v3(8 + Math.sin(t * 1.5) * 0.8, s.bowl + 0.6, -2);
    const sucked = (a, b) => { const u = inv(a, b, t); if (u < 0.3) { const k = u / 0.3; rot = k * 20; return v3(lerp(8, 2, k) + Math.cos(k * 12) * 3 * (1 - k), lerp(s.bowl + 0.6, 9.5, k), -2 + Math.sin(k * 12) * 1.5 * (1 - k)); } rot = u * 30; const p = curve.getPoint((u - 0.3) / 0.7); return v3(p.x, p.y, -1.2); };
    const dropP = (d) => { const k = (t - d) / 0.6; return v3(8, lerp(42, s.bowl + 0.6, ease.in(clamp(k * 1.25))) + (k > 0.8 ? Math.sin((k - 0.8) * 15) * 0.5 : 0), -2); };
    if (t < A.duckA) dp = floatP();
    else if (t < A.duckB) dp = sucked(A.duckA, A.duckB);
    else if (t < drops[0]) dp = null;
    else if (t < drops[0] + 0.6) dp = dropP(drops[0]);
    else if (t < Bc.duckA) dp = floatP();
    else if (t < Bc.duckB) dp = sucked(Bc.duckA, Bc.duckB);
    else if (t < drops[1]) dp = null;
    else if (t < drops[1] + 0.6) dp = dropP(drops[1]);
    else dp = floatP();
    O.duck.visible = !!dp; if (dp) { O.duck.position.copy(dp); O.duck.rotation.set(0, 0.4 + rot, rot * 0.3); }
    const sp = drops.find((d) => t > d + 0.45 && t < d + 1.2);
    if (sp != null) burst(O.splash, t, sp + 0.45, v3(8, s.bowl + 0.5, -2), { speed: 14, grav: 30, life: 0.7, up: 1.2, spread: 0.5 }); else O.splash.userData.count(0);
    return s;
  }

  VXKIT.build = () => {
    const q = (s) => cue(s);
    Object.assign(T, {
      push: q('push'), sucks: q('sucks'), hidden: q('Hidden'), bowlW: q('bowl'), curvy: q('curvy pipe'), hump: q('hump'), when: q('When you flush'), flush: q('flush'), tank: q('tank'), dumps: q('dumps'),
      once: q('once'), climbs: q('climbs'), over: q('over the hump'), falls: q('falls'), side: q('other side'), now: q('Now that'), pulls: q('pulls'), everything: q('everything'),
      slurp: q('slurp'), straw: q('straw'), siphon: q('siphon'), air: q('air gets'), gurgle: q('Gurgle'), stops: q('stops'), left: q('water left'), mistake: q('mistake'),
      plug: q('plug'), sewer: q('sewer smell'), so: q('So every'), every: q('every flush'), big: q('one big'), slurp2: q('slurp#2'),
    });
    buildToilet();
  };

  VXKIT.hud = (ctx, st, t) => {
    const h = st.hud; if (!h || h.show <= 0.01) return;
    ctx.save(); ctx.globalAlpha = h.show;
    const val = h.mode === 'on' ? 'ON!' : h.mode === 'broke' ? 'BROKEN' : 'OFF';
    chip(ctx, 'SIPHON', val, 50, 170, { w: 340, h: 120, size: 58, color: h.mode === 'on' ? (Math.sin(t * 16) > 0 ? '#5fe08a' : '#b8ffcc') : h.mode === 'broke' ? '#ff4d6d' : '#c9cbe0' });
    ctx.restore();
  };
  const hud = (t) => { const s = state(t); return { show: rise(t, T.hidden, T.hidden + 0.3) * fall(t, T.left - 0.3, T.left), mode: s.siphon ? 'on' : t > T.air && t < T.left ? 'broke' : 'off' }; };

  // ------------------------------------------------------------ scenes
  const base = (t) => ({ world: 'bath', bg: ['#0e1a33', '#25406a'], bgGlow: 0.5, hemi: [0xffffff, 0x7a90a8, 0.95], sun: { dir: v3(0.35, 1, 0.75), color: 0xfff6ea, i: 1.7 }, shadowAt: v3(-4, 16, 0), shadowR: 50, exposure: 0.74, bloom: 0.45, bloomThr: 1.15, hud: hud(t) });
  const FULL = camAt(B, [10, 24, 168], [-5, 18, 0], 36);
  const hookCam = (t) => camAt(B, [18 - t * 0.8, 26, 150], [-4, 17, 0], 36);
  VXKIT.scenes.hook = {
    frame(sc, t) {
      animToilet(t);
      const cam = camPath(t, [[0, hookCam(t)], [1.0, camAt(B, [4, 16, 96], [-4, 12, 0]), 0.6], [T.sucks - 0.3, camAt(B, [6, 20, 124], [-4, 15, 0]), 0.6]]);
      return { ...base(t), cam, focus: cam.look, aperture: 5, shake: state(t).siphon ? 0.3 : 0 };
    },
    ui(ctx, sc, t) { badge(ctx, 'NO PUSH', t, T.push - 0.1, { y: 520, bg: '#ff4d6d', edge: '#a3173a', until: T.sucks - 0.05, size: 120 }); slam(ctx, 'IT SUCKS!', t, T.sucks - 0.05, { y: 520, size: 160, color: '#5fe08a', until: sc.T.end + 0.1 }); },
    sfx(sc, S) { S('handleS', 0.05, { gain: -10 }); S('flushS', 0.15, { gain: -6, dur: 2.6 }); S('gurgleS', 2.45, { gain: -10 }); S('quack', 1.05, { gain: -10 }); S('stamp', T.sucks, { gain: -12 }); },
    review: (sc) => [0.3, 1.6, T.sucks + 0.3],
  };

  VXKIT.scenes.pipe = {
    frame(sc, t) {
      animToilet(t);
      const cam = camPath(t, [[0, FULL], [T.curvy - 0.3, camAt(B, [-4, 16, 84], [-7, 11, 0])], [T.hump - 0.1, camAt(B, [-6, 20, 66], [-8, 14, 0])]], 0.8);
      return { ...base(t), cam: drift(cam, t, 0.4), focus: cam.look, aperture: 5 };
    },
    ui(ctx, sc, t) {
      badge(ctx, 'HIDDEN PIPE', t, T.hidden, { y: 520, bg: '#4db8ff', edge: '#1f6fb5', until: T.hump - 0.1, size: 110 });
      pin3d(ctx, at(B, -9, 21.5, 0), 'THE HUMP', t, T.hump - 0.05, { side: 1, dx: 140, dy: -280, color: '#ffd23f', until: sc.T.end + 0.1 });
      // trace the S-bend with a glowing dashed line
      const k = rise(t, T.curvy - 0.1, T.hump + 0.2);
      if (k > 0.01) { ctx.save(); ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.setLineDash([22, 18]); ctx.lineDashOffset = -t * 80; ctx.strokeStyle = 'rgba(255,210,63,0.95)'; ctx.beginPath(); const n = Math.round(60 * k * 0.62); for (let i = 0; i <= n; i++) { const p = curve.getPoint(i / 60); const [x, y] = project(v3(p.x, p.y, 0.6)); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); ctx.restore(); }
    },
    sfx(sc, S) { S('whooshDown', sc.T.at - 0.12); S('pin', T.hidden); S('riser', T.curvy - 0.2, { gain: -16, dur: 1 }); S('pin', T.hump); },
    review: (sc) => [T.bowlW + 0.2, T.hump + 0.3],
  };

  VXKIT.scenes.flush = {
    frame(sc, t) {
      animToilet(t);
      const cam = camPath(t, [[0, camAt(B, [-8, 34, 92], [-14, 32, 0])], [T.dumps + 0.2, camAt(B, [4, 26, 140], [-5, 20, 0])], [T.climbs - 0.1, camAt(B, [-4, 18, 78], [-7, 13, 0])], [T.falls - 0.2, camAt(B, [-6, 10, 88], [-10, 6, 0])]], 0.8);
      return { ...base(t), cam, focus: cam.look, aperture: 5 };
    },
    ui(ctx, sc, t) {
      badge(ctx, 'FLUSH!', t, T.flush - 0.05, { y: 520, bg: '#4db8ff', edge: '#1f6fb5', until: T.dumps, size: 130 });
      badge(ctx, 'ALL AT ONCE', t, T.all, { y: 520, bg: '#ffd23f', edge: '#c8901a', until: T.climbs - 0.05, size: 110, color: UI.ink });
      badge(ctx, 'UP AND OVER...', t, T.climbs, { y: 520, bg: '#c77dff', edge: '#7a3fb5', until: T.falls - 0.05, size: 100 });
      slam(ctx, 'DOWN!', t, T.falls, { y: 520, size: 170, color: '#5fe08a', until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('handleS', T.flush - 0.05, { gain: -8 }); S('flushS', T.dumps - 0.1, { gain: -6, dur: 3.5 }); S('riser', T.climbs, { gain: -14, dur: 1.2 }); S('splashS', T.falls, { gain: -8 }); S('quack', T.when, { gain: -10 }); },
    review: (sc) => [T.when + 0.3, T.once, T.over + 0.3, T.side + 0.3],
  };
  Object.defineProperty(T, 'all', { get() { return cue('all at'); } });

  VXKIT.scenes.siphon = {
    frame(sc, t) {
      animToilet(t);
      const cam = camPath(t, [[0, camAt(B, [-2, 14, 100], [-5, 10, 0])], [T.slurp - 0.3, camAt(B, [8, 20, 128], [-3, 14, 0])], [T.siphon - 0.2, camAt(B, [-6, 16, 84], [-8, 11, 0])]], 0.8);
      return { ...base(t), cam: drift(cam, t, 0.4), focus: cam.look, aperture: 5, shake: 0.35 };
    },
    ui(ctx, sc, t) {
      badge(ctx, 'PULLS EVERYTHING', t, T.pulls - 0.05, { y: 520, bg: '#ff8a3f', edge: '#b5501f', until: T.slurp - 0.1, size: 92 });
      // straw + "SLURP!" icon
      const k = pop(t, T.slurp - 0.05, 0.3) * fall(t, T.siphon - 0.3, T.siphon - 0.1);
      if (k > 0.01) { ctx.save(); ctx.translate(W / 2, 520); ctx.scale(k, k); ctx.rotate(-0.05); gameText(ctx, 'SLURP!', 0, 0, 150, '#7fdcff'); ctx.restore(); }
      slam(ctx, "THAT'S A SIPHON", t, T.siphon - 0.1, { y: 520, size: 110, color: '#ffd23f', until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('roar', sc.T.at, { gain: -8, dur: sc.T.end - sc.T.at }); S('slurpS', T.slurp - 0.1, { gain: -4 }); S('quack', T.pulls + 0.2, { gain: -8 }); S('stamp', T.siphon, { gain: -12 }); },
    review: (sc) => [T.pulls + 0.3, T.slurp + 0.3, T.siphon + 0.3],
  };

  VXKIT.scenes.gurgle = {
    frame(sc, t) {
      animToilet(t);
      const cam = camPath(t, [[0, camAt(B, [-6, 16, 80], [-7, 11, 0])], [T.gurgle - 0.1, camAt(B, [-4, 14, 70], [-6, 10, 0]), 0.3], [T.stops - 0.2, camAt(B, [6, 22, 124], [-4, 15, 0])]], 0.8);
      return { ...base(t), cam, focus: cam.look, aperture: 5, shake: t > T.gurgle && t < T.gurgle + 0.5 ? 0.6 : 0 };
    },
    ui(ctx, sc, t) { badge(ctx, 'AIR GETS IN', t, T.air - 0.05, { y: 520, bg: '#c9cbe0', edge: '#8a8ca8', until: T.gurgle - 0.05, size: 110, color: UI.ink }); slam(ctx, 'GURGLE!', t, T.gurgle, { y: 520, size: 170, color: '#7fdcff', until: T.stops }); badge(ctx, 'STOP.', t, T.stops, { y: 520, bg: '#ff4d6d', edge: '#a3173a', until: sc.T.end + 0.1, size: 130 }); },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('gurgleS', T.air + 0.2, { gain: -4 }); S('stamp', T.stops, { gain: -12 }); S('refill', T.stops + 0.3, { gain: -14, dur: 2.5 }); },
    review: (sc) => [T.air + 0.3, T.gurgle + 0.2, T.stops + 0.3],
  };

  VXKIT.scenes.plug = {
    frame(sc, t) {
      animToilet(t);
      const cam = camPath(t, [[0, camAt(B, [8, 18, 96], [2, 14, 0])], [T.plug - 0.3, camAt(B, [-4, 4, 120], [-8, 2, 0])]], 0.9);
      return { ...base(t), cam: drift(cam, t, 0.4), focus: cam.look, aperture: 5 };
    },
    ui(ctx, sc, t) {
      badge(ctx, 'NOT A MISTAKE', t, T.mistake - 0.15, { y: 520, bg: '#5fe08a', edge: '#2a9a55', until: T.plug - 0.1, size: 110 });
      pin3d(ctx, at(B, -4, 8, 0.5), 'WATER PLUG', t, T.plug, { side: 1, dx: 160, dy: -320, color: '#4db8ff', until: sc.T.end + 0.1 });
      pin3d(ctx, at(B, -13.5, -6, 0.5), 'SEWER SMELL', t, T.sewer, { side: 1, dx: 160, dy: 260, color: '#8ad84a', until: sc.T.end + 0.1 });
      badge(ctx, 'BLOCKED!', t, T.sewer + 0.5, { y: 520, bg: '#8ad84a', edge: '#4a9a2a', until: sc.T.end + 0.1, size: 120, color: UI.ink });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('pin', T.mistake - 0.1); S('pin', T.plug); S('stinkS', T.sewer - 0.2, { gain: -10 }); S('bonk', T.sewer + 0.5, { gain: -8 }); },
    review: (sc) => [T.left + 0.4, T.plug + 0.3, T.sewer + 0.6],
  };

  VXKIT.scenes.end = {
    frame(sc, t) {
      animToilet(t);
      const k = rise(t, sc.T.at, DURATION - 0.05);
      const cam = camLerp(camAt(B, [12, 26, 110], [0, 17, 0]), hookCam(0), ease.inOutSine(k));
      return { ...base(t), cam, focus: cam.look, aperture: 5 };
    },
    ui(ctx, sc, t) { badge(ctx, 'EVERY FLUSH...', t, T.every - 0.1, { y: 520, bg: '#4db8ff', edge: '#1f6fb5', until: T.slurp2 - 0.1, size: 110 }); slam(ctx, 'ONE BIG SLURP', t, T.slurp2 - 0.1, { y: 520, size: 120, color: '#7fdcff', until: DURATION + 1 }); },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('fallS', T.so - 0.05, { gain: -12 }); S('splashS', T.so + 0.35, { gain: -8 }); S('quack', T.so + 0.6, { gain: -8 }); S('slurpS', T.slurp2, { gain: -6 }); },
    review: (sc) => [T.so + 0.6, T.slurp2 + 0.3, DURATION - 0.05],
  };
})();
