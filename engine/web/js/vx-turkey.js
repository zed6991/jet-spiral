// "Turkey Doesn't Make You Sleepy" (shorts/turkey-sleep): voxel game diorama.
// Worlds: dinner  a holiday dinner table: a roast turkey on a platter, a blocky diner who nods off; for the feast the plate grows a
//                 mountain of stuffing, potatoes, cranberry and pie (instanced chunks) next to a pie and a glass of wine
//         lab     a "crafting chain": tryptophan -> serotonin -> melatonin (glowing ring molecules with arrows); further along,
//                 three podiums (turkey, chicken, beef) whose tryptophan bars rise to the same height
//         gate    the brain's gate: a crowd of amino-acid blockheads jostling at a narrow glowing door; they get in one by one,
//                 the purple tryptophan keeps getting shoved to the back
'use strict';

(() => {
  const DN = v3(0, 0, 0), LB = v3(400, 0, 0), GT = v3(800, 0, 0);
  const T = {}, O = {};
  const NCROWD = 11;

  function turkeyVox() {
    const v = new Vox(), B = 0xc8782a, B2 = 0xa85e1c, B3 = 0xe0963c;
    v.sphere(0, 0, 0, 7, (x, y, z) => (y > 3 ? B3 : hash(x * 3 + y * 7 + z * 5) < 0.5 ? B : B2), 0, 0.75);
    for (const s of [-1, 1]) { v.line([s * 5, 0, 4], [s * 7, 2, 9], B2, 2); v.box(s * 7, 2, 10, s * 7, 3, 12, 0xfff6e6); v.sphere(s * 7, 3, 12, 1, 0xfff6e6); }
    for (const s of [-1, 1]) v.line([s * 6, 1, -2], [s * 8, 3, -4], B2, 1.2);
    return v;
  }
  function buildDinner() {
    const w = world('dinner', new THREE.Group());
    const v = new Vox();
    v.box(-44, -14, -30, 44, -13, 30, (x, y, z) => ((Math.floor(x / 6) + Math.floor(z / 6)) % 2 ? 0x7a4a2a : 0x6a3e22));
    v.box(-44, -12, -30, 44, 30, -30, (x, y) => (y % 10 === 0 ? 0x5a2a20 : Math.floor(x / 4) % 2 ? 0x8a3a2a : 0x7a3226));
    v.box(-30, -1, -14, 30, 0, 14, (x, y, z) => (Math.abs(z) > 11 ? 0xd84a3a : (Math.floor(x / 3) + Math.floor(z / 3)) % 2 ? 0xfff6e6 : 0xf4e8d4));  // table cloth
    for (const [x, z] of [[-27, -11], [27, -11], [-27, 11], [27, 11]]) v.box(x, -12, z, x + 1, -2, z + 1, 0x6b4529);
    for (let a = 0; a < 40; a++) { const ang = a / 40 * TAU; for (let r = 0; r <= 10; r++) v.set(Math.round(Math.cos(ang) * r * 1.3), 1, Math.round(Math.sin(ang) * r * 0.8), r > 8 ? 0xc8d0de : 0xeef2f8); }  // platter
    for (const x of [-20, 20]) for (let a = 0; a < 30; a++) { const ang = a / 30 * TAU; for (let r = 0; r <= 6; r++) v.set(x + Math.round(Math.cos(ang) * r), 1, -6 + Math.round(Math.sin(ang) * r), r > 4 ? 0x9ab0c8 : 0xffffff); }
    for (const [x, z] of [[-8, 10], [8, 10], [0, 11]]) { v.box(x, 1, z, x, 6, z, 0xfff1d8); v.set(x, 7, z, 0xffb020, 2.5); }  // candles
    w.add(voxMesh(v));
    O.turkey = voxMesh(turkeyVox(), { size: 0.9 }); O.turkey.position.set(0, 6.5, 0); w.add(O.turkey);
    O.diner = voxChar({ shirt: 0x6a5acd, pants: 0x2e3550, hair: 0x5a3a20 });
    O.dinerG = new THREE.Group(); O.dinerG.add(O.diner.root); O.dinerG.scale.setScalar(1.3); O.dinerG.position.set(20, -7.7, -17); O.dinerG.rotation.y = 0; w.add(O.dinerG);
    const ch = new Vox(); ch.box(-4, 0, -4, 4, 1, 4, 0x8a5a36); ch.box(-4, 2, 4, 4, 14, 5, 0x8a5a36); for (const [x, z] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) ch.box(x, -10, z, x, -1, z, 0x6b4529);
    O.chair = voxMesh(ch, { size: 0.9 }); O.chair.position.set(20, -3.5, -20.5); O.chair.rotation.y = Math.PI; w.add(O.chair);
    O.pile = vxParticles(w, 220, 0xffffff, 0, 1.0); tintParticles(O.pile, [0xb07a3a, 0xc88a4a, 0xfff1d0, 0xf4e0b0, 0xd8283a, 0xe8a040, 0x7aa83a]);
    const pie = new Vox(); for (let a = 0; a < 48; a++) { const ang = a / 48 * TAU; for (let r = 0; r <= 6; r++) for (let y = 0; y <= 2; y++) { if (ang > 5.3 && r < 6) continue; pie.set(Math.round(Math.cos(ang) * r), y, Math.round(Math.sin(ang) * r), r > 5 ? 0xd89a50 : y === 2 ? 0xe07a2a : 0xd8702a); } }
    O.pie = voxMesh(pie, { size: 0.8 }); O.pie.position.set(-20, 1.5, 4); w.add(O.pie);
    const gl = new Vox(); gl.box(-1, 0, -1, 1, 0, 1, 0xd8e8f8); gl.box(0, 1, 0, 0, 4, 0, 0xd8e8f8); gl.box(-2, 5, -2, 2, 9, 2, (x, y, z) => (Math.abs(x) === 2 || Math.abs(z) === 2 ? (y < 8 ? 0x8a1030 : 0xd8e8f8) : y < 8 ? 0x8a1030 : null));
    O.wine = voxMesh(gl, { size: 0.8 }); O.wine.position.set(11, 1.5, -10); w.add(O.wine);
    O.zz = vxParticles(w, 12, 0x9ad8ff, 1.6, 1.2);
    O.steam = vxParticles(w, 40, 0xffffff, 0.9, 0.5);
  }
  function animDinner(t, o = {}) {
    const sleep = o.sleep ?? 0, nod = sleep * (0.75 + 0.25 * Math.sin(t * 2.2));
    O.diner.pose({ legL: [-1.5, 0, 0], legR: [-1.5, 0, 0], armL: [-1.1 + sleep * 0.6, 0, -0.2], armR: [-1.1 + sleep * 0.6, 0, 0.2], head: [nod * 0.7, 0, nod * 0.15], body: [sleep * 0.25, 0, 0], open: (o.yawn ?? 0) > 0.4 });
    const pk = clamp(o.pile ?? 0), n = Math.round(220 * pk);
    for (let i = 0; i < n; i++) {
      const layer = Math.floor(Math.sqrt(i) * 0.5), a = H1(i, 1) * TAU, rr = Math.max(0.6, 5.6 - layer * 0.6) * Math.sqrt(H1(i, 2));
      const born = i / 220, k = clamp((pk - born) * 12);
      O.pile.userData.put(i, [20 + Math.cos(a) * rr, 2 + layer * 0.75 + (1 - k) * 6, -6 + Math.sin(a) * rr * 0.9], [H1(i, 3) * 3, H1(i, 4) * 3, 0], 1.3 * k);
    }
    O.pile.userData.count(n);
    O.pie.visible = (o.pie ?? 0) > 0; O.pie.scale.setScalar(0.001 + pop(t, o.pieAt ?? 0, 0.3));
    O.wine.visible = (o.wine ?? 0) > 0; O.wine.scale.setScalar(0.001 + pop(t, o.wineAt ?? 0, 0.3));
    for (let i = 0; i < 12; i++) { const lt = ((t * 0.5 + i / 12) % 1); O.zz.userData.put(i, [20 + lt * 6 + Math.sin(lt * 8) * 1.5, 12 + lt * 14, -18], [0, 0, 0], sleep * Math.sin(lt * Math.PI) * (0.6 + (i % 3) * 0.3)); }
    O.zz.userData.count(sleep > 0.05 ? 12 : 0);
    riseField(O.steam, t, [-6, 6, -4, 4, 9, 20], 0.7, { speed: 3, size: 0.5 });
  }

  // ------------------------------------------------------------ lab
  function ringMol(col, glow, extra) {
    const v = new Vox();
    for (let a = 0; a < 6; a++) { const p = [Math.cos(a / 6 * TAU) * 4, Math.sin(a / 6 * TAU) * 4], q = [Math.cos((a + 1) / 6 * TAU) * 4, Math.sin((a + 1) / 6 * TAU) * 4]; v.line([p[0], p[1], 0], [q[0], q[1], 0], col, 0.8, glow); v.sphere(Math.round(p[0]), Math.round(p[1]), 0, 1.3, 0xffffff, 1.2); }
    for (let a = 0; a < 5; a++) { const p = [7 + Math.cos(a / 5 * TAU + Math.PI) * 3.4, Math.sin(a / 5 * TAU + Math.PI) * 3.4], q = [7 + Math.cos((a + 1) / 5 * TAU + Math.PI) * 3.4, Math.sin((a + 1) / 5 * TAU + Math.PI) * 3.4]; v.line([p[0], p[1], 0], [q[0], q[1], 0], col, 0.8, glow); }
    v.line([10, 0, 0], [14, 4, 0], col, 0.8, glow); v.sphere(14, 4, 0, 1.6, extra, 1.4);
    return v;
  }
  function buildLab() {
    const w = world('lab', new THREE.Group()); w.position.copy(LB);
    const v = new Vox(); v.box(-90, -12, -24, 90, -11, 24, (x, y, z) => ((x + z) % 2 ? 0x241f4f : 0x1e1a44)); w.add(voxMesh(v));
    O.mols = [[0xc77dff, 0xff4d6d], [0xff8a3d, 0xffd23f], [0x4db8ff, 0xe8f0ff]].map(([c, e], i) => { const m = voxMesh(ringMol(c, 1.6, e), { size: 0.7 }); m.position.set(-40 + i * 32, 6, 0); w.add(m); return m; });
    const ar = new Vox(); ar.box(-5, -1, 0, 3, 1, 0, 0xffffff, 1.3); for (let k = 0; k < 4; k++) ar.box(3 + k, -3 + k, 0, 3 + k, 3 - k, 0, 0xffffff, 1.3);
    O.arrows = [0, 1].map((i) => { const m = voxMesh(ar, { size: 0.8 }); m.position.set(-24 + i * 32, 6, 0); w.add(m); return m; });
    const moon = new Vox(); moon.sphere(0, 0, 0, 4, 0xfff1a8, 2); moon.sphere(2, 1, 0, 3.6, null); for (let x = -5; x <= 6; x++) for (let y = -5; y <= 6; y++) for (let z = -5; z <= 5; z++) if (Math.hypot(x - 2, y - 1, z) < 3.6) moon.del(x, y, z);
    O.moon = voxMesh(moon, { size: 0.8 }); O.moon.position.set(32, 17, -4); w.add(O.moon);
    // podiums at x = +60.. (far along the lab floor)
    O.pods = [];
    const foods = [turkeyLeg(0xc8782a), turkeyLeg(0xe8b070), steak()];
    foods.forEach((f, i) => {
      const g = new THREE.Group(); g.position.set(60 + (i - 1) * 16, -11, 0); w.add(g);
      const p = new Vox(); p.box(-5, 0, -5, 5, 4 + (i === 1 ? 0 : 0), 5, [0x6a5acd, 0x4db8ff, 0xff4d6d][i]); g.add(voxMesh(p));
      const fm = voxMesh(f, { size: 0.6 }); fm.position.set(0, 7, 0); g.add(fm);
      const bar = new Vox(); bar.box(-1, 0, -1, 1, 0, 1, 0x7dff8a, 1.6); const bm = voxMesh(bar); bm.position.set(0, 13, 4); g.add(bm);
      O.pods.push({ g, fm, bm });
    });
  }
  function turkeyLeg(c) { const v = new Vox(); v.sphere(0, 2, 0, 4, c, 0, 0.9); v.box(-1, -6, -1, 1, -2, 1, 0xfff6e6); v.sphere(0, -7, 0, 1.6, 0xfff6e6); return v; }
  function steak() { const v = new Vox(); for (let x = -7; x <= 7; x++) for (let z = -5; z <= 5; z++) { const e = (x / 7) ** 2 + (z / 5) ** 2; if (e > 1) continue; for (let y = 0; y <= 2; y++) v.set(x, y, z, e > 0.75 ? 0xf4e0c8 : (x + z) % 4 === 0 && y === 2 ? 0x5a2a1a : 0x8a3a2a); } return v; }

  // ------------------------------------------------------------ gate
  function buildGate() {
    const w = world('gate', new THREE.Group()); w.position.copy(GT);
    const v = new Vox();
    v.box(-40, -2, -30, 40, -1, 30, (x, y, z) => ((Math.floor(x / 4) + Math.floor(z / 4)) % 2 ? 0x8a2a40 : 0x7a2236));
    for (let x = -40; x <= 40; x++) for (let y = 0; y <= 22; y++) for (let z = -16; z <= -14; z++) { if (Math.abs(x) <= 2 && y <= 9) continue; v.set(x, y, z, Math.abs(x) <= 4 && y <= 11 ? 0x4db8ff : hash(x * 3 + y * 5) < 0.5 ? 0xff9ab4 : 0xf27a98, Math.abs(x) <= 4 && y <= 11 ? 1.4 : 0); }
    for (let x = -40; x <= 40; x++) for (let z = -40; z <= -17; z++) v.set(x, -1, z, (x + z) % 2 ? 0xf4b8d0 : 0xe8a0c0);
    w.add(voxMesh(v));
    const cols = [0xff4d6d, 0x4db8ff, 0xffd23f, 0x7dff8a, 0xff8a3d, 0x4dffd8, 0xffb0c0, 0x9ad8ff, 0xd8ff4d, 0xf4f4f8];
    O.crowd = Array.from({ length: NCROWD }, (_, i) => {
      const trp = i === NCROWD - 1;
      const c = voxChar({ size: 0.45, shirt: trp ? 0x9a4dff : cols[i % cols.length], pants: trp ? 0x5a2aa0 : 0x2e3550, hair: trp ? 0xc77dff : 0x2a1a10, badgeCol: trp ? 0xffffff : null, hat: trp ? (h) => h.box(-4, 8, -4, 3, 9, 3, 0x9a4dff) : null });
      const g = new THREE.Group(); g.add(c.root); w.add(g); return { c, g, trp };
    });
    O.dust = vxParticles(w, 30, 0xffffff, 1, 0.4);
  }
  function animGate(t, t0, o = {}) {
    const lt = Math.max(0, t - t0), push = o.push ?? 1;
    O.crowd.forEach(({ c, g, trp }, i) => {
      const order = trp ? 99 : i, goAt = 0.5 + order * 0.32;           // the others slip through one by one
      const thru = trp ? 0 : clamp((lt - goAt) / 0.5);
      let x = (H1(i, 1) - 0.5) * 20 + Math.sin(lt * 3 + i) * 1.4 * push, z = -4 + H1(i, 2) * 18 + Math.cos(lt * 2.5 + i * 2) * 1.2 * push;
      if (trp) { x = Math.sin(lt * 2.2) * 6; z = 16 + Math.sin(lt * 4) * 1.5; }
      x = lerp(x, 0, smooth(thru * 2)); z = thru < 0.5 ? lerp(z, -12, smooth(thru * 2)) : lerp(-12, -28, smooth(thru * 2 - 1));
      g.position.set(x, -0.5 + (trp ? Math.abs(Math.sin(lt * 7)) * 1.5 : 0), z); g.rotation.y = Math.PI + (trp ? Math.sin(lt * 4) * 0.4 : Math.sin(lt * 2 + i) * 0.3);
      c.walk(lt * 9 + i, trp ? 1 : 0.6, trp ? { armL: [-2.8, 0, -0.3], armR: [-2.8 + Math.sin(lt * 12) * 0.4, 0, 0.3], open: true } : {});
    });
  }

  VXKIT.build = () => {
    const q = (s) => cue(s);
    Object.assign(T, {
      sleepy: q('make you sleepy'), blames: q('blames'), trp: q('the tryptophan'), amino: q('amino acid'), serotonin: q('serotonin'), melatonin: q('melatonin'), sleepChem: q('sleep chemical'),
      chicken: q('But chicken'), same: q('same amount'), beef: q('So does beef'), nobody: q('Nobody naps'), sandwich: q('chicken sandwich'),
      own: q('on its own'), barely: q('barely reaches'), fight: q('fight a crowd'), getIn: q('get in'),
      knocks: q('knocks you out'), rest: q('rest of the plate'), stuffing: q('stuffing'), potatoes: q('potatoes'), pie: q('pie'), wine: q('glass of wine'),
      huge: q('A huge'), drowsy: q('drowsy'), turkeys: q("Turkey's just"), blamed: q('gets blamed'),
    });
    buildDinner(); buildLab(); buildGate();
  };

  // ------------------------------------------------------------ looks
  const dnBase = { world: 'dinner', bg: ['#3a1a10', '#8a4a2a'], bgGlow: 0.5, hemi: [0xffe8d0, 0x5a3020, 0.85], sun: { dir: v3(-0.4, 1, 0.6), color: 0xffd8a8, i: 2.0 }, shadowAt: v3(0, 0, 4), shadowR: 45, exposure: 0.5, bloom: 0.45, bloomThr: 1.1, sat: 1.25 };
  const lbBase = { world: 'lab', bg: ['#0a0a2a', '#2a2460'], bgGlow: 0.5, hemi: [0xe8e0ff, 0x20183a, 0.9], sun: { dir: v3(0.3, 1, 0.7), color: 0xffffff, i: 1.8 }, shadowAt: LB, shadowR: 90, exposure: 0.62, bloom: 0.55, bloomThr: 0.95, sat: 1.25 };
  const gtBase = { world: 'gate', bg: ['#2a0a1e', '#7a2a4a'], bgGlow: 0.4, hemi: [0xffe8f0, 0x40102a, 0.9], sun: { dir: v3(0.3, 1, 0.8), color: 0xfff0f0, i: 1.9 }, shadowAt: GT, shadowR: 45, exposure: 0.5, bloom: 0.5, bloomThr: 1.05, sat: 1.2 };
  const hookCam = (t) => camAt(DN, [-14 + t * 1.5, 42, 92], [6, 0, -2], 36);

  VXKIT.scenes.hook = {
    frame(sc, t) {
      animDinner(t, { sleep: rise(t, 0.3, T.sleepy + 0.2) * 0.8, yawn: bump(t, 0.2, 1.2) });
      O.turkey.rotation.y = Math.sin(t * 0.8) * 0.15;
      const cam = camLerp(hookCam(t), camAt(DN, [4, 26, 56], [14, 6, -10], 36), ease.inOutSine(rise(t, T.sleepy, sc.T.end)));
      return { ...dnBase, cam, focus: at(DN, 10, 4, -8), aperture: 9 };
    },
    ui(ctx, sc, t) { badge(ctx, 'TURKEY = SLEEPY?', t, 0.1, { y: 560, bg: '#ff8a3d', edge: '#a8420d', size: 96, until: T.sleepy + 0.3 }); slam(ctx, 'MYTH', t, T.sleepy + 0.35, { y: 560, size: 180, color: '#ff4d6d', until: sc.T.end + 0.1 }); },
    sfx(sc, S) { S('yawn', 0.2, { gain: -6 }); S('snore', T.sleepy - 0.2, { gain: -10 }); S('stamp', T.sleepy + 0.35, { gain: -6 }); S('buzz', T.sleepy + 0.4, { gain: -14 }); },
    review: () => [0.5, T.sleepy + 0.6],
  };

  VXKIT.scenes.blame = {
    frame(sc, t) {
      const ks = [rise(t, T.trp - 0.2, T.trp + 0.2), rise(t, T.serotonin - 0.15, T.serotonin + 0.2), rise(t, T.melatonin - 0.15, T.melatonin + 0.2)];
      O.mols.forEach((m, i) => { m.scale.setScalar(ks[i] * (1 + 0.08 * Math.sin(t * 3 + i)) + 0.001); m.rotation.y = Math.sin(t + i) * 0.4; m.rotation.z = t * 0.2 + i; });
      O.arrows.forEach((a, i) => { a.visible = ks[i + 1] > 0.05; a.scale.setScalar(ks[i + 1] + 0.001); });
      O.moon.scale.setScalar(rise(t, T.sleepChem - 0.2, T.sleepChem + 0.2) + 0.001); O.moon.rotation.z = Math.sin(t * 2) * 0.2;
      O.pods.forEach((p) => (p.g.visible = false));
      const fx = -40 + 32 * ease.inOutSine(rise(t, T.serotonin - 0.45, T.serotonin + 0.05)) + 34 * ease.inOutSine(rise(t, T.melatonin - 0.45, T.melatonin + 0.05));
      const cam = camAt(LB, [fx + 4, 12, 46], [fx, 8, 0], 36);
      return { ...lbBase, cam: drift(cam, t, 0.5), focus: at(LB, fx, 7, 0), aperture: 8 };
    },
    ui(ctx, sc, t) {
      badge(ctx, 'BLAMED:', t, T.blames - 0.05, { y: 470, bg: '#3a3f55', edge: '#16182a', size: 80, until: sc.T.end + 0.1 });
      slam(ctx, 'TRYPTOPHAN', t, T.trp, { y: 620, size: 120, color: '#c77dff', until: T.amino });
      pin3d(ctx, at(LB, -4, 9, 0), 'SEROTONIN', t, T.serotonin, { side: 1, dx: 60, dy: 230, color: '#ff8a3d' });
      pin3d(ctx, at(LB, 28, 9, 0), 'MELATONIN', t, T.melatonin, { side: -1, dx: 60, dy: 230, color: '#4db8ff' });
      badge(ctx, 'SLEEP CHEMICAL', t, T.sleepChem - 0.05, { y: 620, bg: '#4db8ff', edge: '#1f6fb5', size: 96, until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('pin', T.trp); S('craft', T.serotonin - 0.1, { gain: -8 }); S('craft', T.melatonin - 0.1, { gain: -8 }); S('lullaby', T.sleepChem - 0.1, { gain: -10 }); },
    review: () => [T.trp + 0.3, T.serotonin + 0.3, T.sleepChem + 0.3],
  };

  VXKIT.scenes.compare = {
    frame(sc, t) {
      O.mols.forEach((m) => (m.scale.setScalar(0.001))); O.arrows.forEach((a) => (a.visible = false)); O.moon.scale.setScalar(0.001);
      const appear = [T.chicken - 0.4, T.chicken + 0.1, T.beef];
      O.pods.forEach((p, i) => { const k = pop(t, appear[i], 0.35); p.g.visible = true; p.g.scale.setScalar(k + 0.001); p.fm.rotation.y = t * 0.8; const hgt = rise(t, appear[i] + 0.2, (i === 2 ? T.beef : T.same) + 0.4) * 12; p.bm.scale.set(1, hgt + 0.01, 1); p.bm.position.y = 13; });
      const cam = camLerp(camAt(LB, [60, 40, 124], [60, 2, 0], 36), camAt(LB, [70, 34, 114], [60, 3, 0], 36), rise(t, sc.T.at, sc.T.end));
      return { ...lbBase, cam, focus: at(LB, 60, 4, 0), aperture: 8, bg: ['#141a3a', '#3a4a8a'] };
    },
    ui(ctx, sc, t) {
      chip(ctx, 'TRYPTOPHAN', '≈ SAME', 60, 170, { w: 440, h: 120, size: 56, color: '#7dff8a' });
      const lab = ['TURKEY', 'CHICKEN', 'BEEF'], at0 = [T.chicken - 0.3, T.chicken + 0.2, T.beef + 0.1];
      lab.forEach((s, i) => pin3d(ctx, at(LB, 60 + (i - 1) * 16, 26, 4), s, t, at0[i], { side: 1, dx: 0, dy: -70, size: 44, color: ['#c77dff', '#4db8ff', '#ff4d6d'][i] }));
      badge(ctx, 'NO NAPS HERE', t, T.nobody, { y: 560, bg: '#ffd23f', edge: '#c8901a', color: '#fff', size: 110, until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('pop', T.chicken - 0.35, { gain: -8 }); S('pop', T.chicken + 0.15, { gain: -8 }); S('pop', T.beef + 0.05, { gain: -8 }); S('fill', T.same - 0.2, { gain: -10 }); S('ding', T.nobody, { gain: -10 }); },
    review: () => [T.same + 0.3, T.beef + 0.4, T.sandwich],
  };

  VXKIT.scenes.gate = {
    frame(sc, t) {
      animGate(t, T.fight - 0.3, { push: rise(t, T.fight - 0.3, T.fight) });
      const cam = camLerp(camAt(GT, [26, 46, 92], [0, 4, -2], 36), camAt(GT, [18, 36, 78], [0, 4, 0], 36), ease.inOutSine(rise(t, sc.T.at, sc.T.end)));
      return { ...gtBase, cam, focus: at(GT, 0, 4, 0), aperture: 9 };
    },
    ui(ctx, sc, t) {
      pin3d(ctx, at(GT, 0, 12, -15), 'BRAIN GATE', t, T.barely - 0.2, { side: -1, dx: 100, dy: -120, color: '#4db8ff' });
      const trp = O.crowd[NCROWD - 1].g.position, p = at(GT, trp.x, trp.y + 10, trp.z);
      pin3d(ctx, p, 'TRYPTOPHAN', t, T.fight - 0.1, { side: 1, dx: 80, dy: -140, color: '#c77dff' });
      badge(ctx, 'STUCK IN LINE', t, T.getIn - 0.1, { y: 560, bg: '#ff4d6d', edge: '#a3173a', size: 104, until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('whooshDown', sc.T.at - 0.1); S('crowd', T.fight - 0.2, { gain: -8 }); S('boing', T.getIn, { gain: -8 }); S('buzz', T.getIn + 0.2, { gain: -14 }); },
    review: () => [T.barely + 0.3, T.fight + 0.6, T.getIn + 0.3],
  };

  VXKIT.scenes.feast = {
    frame(sc, t) {
      const pile = rise(t, T.stuffing - 0.2, T.potatoes + 0.6) * 0.75 + rise(t, T.huge, T.drowsy) * 0.25;
      animDinner(t, { pile, pie: t > T.pie - 0.1 ? 1 : 0, pieAt: T.pie - 0.1, wine: t > T.wine - 0.1 ? 1 : 0, wineAt: T.wine - 0.1, sleep: rise(t, T.huge, T.drowsy + 0.3) });
      O.turkey.rotation.y = 0;
      const cam = camPath(t, [[0, camAt(DN, [-6, 36, 70], [6, 2, -2], 36)], [T.rest - 0.1, camAt(DN, [32, 24, 34], [18, 4, -6], 36), 0.7], [T.huge - 0.2, camAt(DN, [34, 22, 30], [20, 7, -14], 36), 1.0]]);
      return { ...dnBase, cam: drift(cam, t, 0.4), focus: cam.look, aperture: 9 };
    },
    ui(ctx, sc, t) {
      badge(ctx, 'THE REST OF THE PLATE', t, T.rest - 0.05, { y: 560, bg: '#ff8a3d', edge: '#a8420d', size: 76, until: T.stuffing - 0.1 });
      const items = [['STUFFING', T.stuffing, '#c88a4a'], ['POTATOES', T.potatoes, '#f4e0b0'], ['PIE', T.pie, '#e07a2a'], ['WINE', T.wine, '#d8283a']];
      items.forEach(([s, a, c], i) => { const k = pop(t, a - 0.05, 0.25) * (1 - prog(t, T.huge - 0.2, T.huge)); if (k > 0.01) { ctx.save(); ctx.translate(W / 2 + (i % 2 ? 250 : -250), 440 + Math.floor(i / 2) * 140 + (i % 2) * 40); ctx.rotate(i % 2 ? 0.05 : -0.05); ctx.scale(k, k); gameText(ctx, `+ ${s}`, 0, 0, 62, c); ctx.restore(); } });
      slam(ctx, 'CARB COMA', t, T.drowsy - 0.1, { y: 560, size: 150, color: '#9ad8ff', until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('plop', T.stuffing, { gain: -6 }); S('plop', T.potatoes, { gain: -6 }); S('pop', T.pie - 0.05, { gain: -6 }); S('clink', T.wine - 0.05, { gain: -8 }); S('snore', T.drowsy, { gain: -6 }); S('stamp', T.drowsy, { gain: -10 }); },
    review: () => [T.stuffing + 0.3, T.pie + 0.2, T.wine + 0.4, T.drowsy + 0.4],
  };

  VXKIT.scenes.end = {
    frame(sc, t) {
      animDinner(t, { pile: 1, pie: 1, wine: 1, sleep: 1, pieAt: -9, wineAt: -9 });
      O.turkey.rotation.y = Math.sin(t * 6) * 0.1 * rise(t, T.blamed - 0.2, T.blamed);
      const cam = camLerp(camAt(DN, [12, 22, 46], [0, 6, 0], 36), hookCam(0), ease.inOutSine(rise(t, T.blamed + 0.4, DURATION)));
      return { ...dnBase, cam, focus: at(DN, 0, 6, 0), aperture: 10, rays: { at: at(DN, 0, 40, 0), k: 0.4, col: 0xffe0a0 } };
    },
    ui(ctx, sc, t) { pin3d(ctx, at(DN, 0, 12, 0), 'INNOCENT', t, sc.T.at + 0.3, { side: -1, dx: 120, dy: -180, color: '#7dff8a' }); slam(ctx, 'FRAMED!', t, T.blamed - 0.1, { y: 560, size: 170, color: '#ff8a3d', until: DURATION + 1 }); },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('gobble', sc.T.at + 0.2, { gain: -6 }); S('stamp', T.blamed, { gain: -6 }); },
    review: () => [T.turkeys + 0.4, T.blamed + 0.3, DURATION - 0.05],
  };
})();
