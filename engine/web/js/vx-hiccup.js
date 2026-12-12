// "The Man Who Hiccupped for 68 Years" (shorts/hiccup-68): voxel game diorama.
// Worlds: farm   a 1920s farm island (barn, fence, hay, a windmill): Charles jolts with every HIC!; he ages from 1922 to 1990
//         body   a cutaway torso: lungs, a dome diaphragm that twitches, air rushing down the windpipe, a voice-box flap that slams shut
//         pond   underwater: tadpoles pumping water in through the mouth and out over feathery gills
// HUD: HICS counter and a YEAR chip. HIC! bubbles pop on every hiccup.
'use strict';

(() => {
  const FM = v3(0, 0, 0), BD = v3(400, 0, 0), PD = v3(800, 0, 0);
  const T = {}, O = {};
  let HICS = [];   // times of hiccups on the farm

  // ------------------------------------------------------------ farm
  function farmer(old) {
    const ch = voxChar({ size: 0.45, shirt: 0xc8402f, pants: 0x3d6bb3, hair: old ? 0xf2f2f2 : 0x5a3a20, skin: old ? 0xf0c4a4 : 0xf2c29b, beard: old ? 0xf2f2f2 : null, belt: 0x3d6bb3,
      hat: (h) => { h.box(-6, 8, -6, 5, 8, 5, 0xe8c66a); h.box(-4, 9, -4, 3, 11, 3, 0xd8b65a); h.box(-4, 9, -4, 3, 9, 3, 0x8a4a2a); if (old) { h.box(-3, 3, 4, -2, 3, 5, 0x333333); h.box(1, 3, 4, 2, 3, 5, 0x333333); h.box(-1, 3, 5, 0, 3, 5, 0x333333); } } });
    // overall straps
    const sv = new Vox(); sv.box(-3, 1, 3, -2, 8, 3, 0x3d6bb3); sv.box(1, 1, 3, 2, 8, 3, 0x3d6bb3);
    ch.body.add(voxMesh(sv, { size: 0.45, center: [-0.5, 0, 0] }));
    return ch;
  }
  function buildFarm() {
    const w = world('farm', new THREE.Group());
    const I = voxIsland({ R: 28, depth: 20, bumps: 0.4, top: [0x7cc24a, 0x6aae3c], seed: 11 });
    const v = I.v, y0 = 1;
    // barn
    v.box(-24, y0, -22, -6, y0 + 12, -10, (x, y, z) => (x === -24 || x === -6 || y === y0 + 12 || (z === -10 && (x === -15 || y === y0 + 6)) ? 0xffffff : 0xc0392b));
    v.box(-17, y0, -10, -13, y0 + 7, -10, (x, y) => ((x + y) % 2 ? 0xffffff : 0x8a2a1e));
    for (let k = 0; k <= 9; k++) v.box(-25 + k, y0 + 13 + k, -23, -5 - k, y0 + 13 + k, -9, k % 2 ? 0x5a4a44 : 0x6a5a54);
    // windmill
    v.box(14, y0, -18, 15, y0 + 22, -17, 0x9aa3b8);
    // fence + hay bales
    for (let x = -26; x <= 26; x += 3) v.box(x, y0, 16, x, y0 + 3, 16, 0xa07850); v.box(-26, y0 + 2, 16, 26, y0 + 2, 16, 0xa07850);
    for (const [x, z] of [[10, -4], [14, -6], [12, -2]]) v.box(x, y0, z, x + 3, y0 + 2, z + 2, (xx, yy) => (yy === y0 + 1 ? 0xd8a840 : 0xe8c060));
    for (const [x, z] of [[-24, 6], [22, 8], [-4, -24]]) voxTree(v, x, I.topAt(x, z), z, 11);
    w.add(voxMesh(v));
    const bl = new Vox(); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; for (let r = 1; r < 9; r++) bl.box(Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r), 0, Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r), 0, r > 2 ? 0xffffff : 0x9aa3b8); }
    O.blades = voxMesh(bl); O.blades.position.set(14.5, y0 + 22, -15.5); w.add(O.blades);
    O.young = farmer(false); O.old = farmer(true);
    for (const c of [O.young, O.old]) { c.root.position.set(0, y0, 4); w.add(c.root); }
    O.puff = vxParticles(w, 40, 0xffffff, 1, 1);
    O.leaves = vxParticles(w, 30, 0xffe08a, 0.6, 0.5);
  }
  // ------------------------------------------------------------ body
  function buildBody() {
    const w = world('body', new THREE.Group()); w.position.copy(BD);
    const v = new Vox();
    // torso silhouette (back plate) + neck + head
    for (let x = -18; x <= 18; x++) for (let y = -2; y <= 34; y++) { const e = Math.abs(x) / 18 + Math.max(0, (y - 26) / 12) ** 2; if (e <= 1) v.set(x, y, -7, e > 0.92 ? 0xd88c6a : 0xf2c29b); }
    v.box(-4, 34, -7, 4, 40, -7, 0xf2c29b);
    v.sphere(0, 49, -3, 8.5, (x, y, z) => (y > 54 ? 0x5a3a20 : 0xf2c29b), 0, 1);
    for (const sx of [-3, 3]) { v.box(sx - 1, 49, 5, sx, 50, 5, 0x15121c); v.set(sx, 50, 5, 0xffffff); }
    v.box(-2, 45, 5, 1, 46, 5, 0x8a3b3b);
    // ribs
    for (let y = 12; y <= 30; y += 4) for (let x = -15; x <= 15; x++) { const yy = y + Math.round(Math.abs(x) * -0.15); if (Math.abs(x) > 2) v.set(x, yy, 4, 0xf4eee0); }
    v.box(-1, 10, 4, 0, 32, 4, 0xf4eee0);
    // windpipe (rings) from the neck to the lungs
    for (let y = 22; y <= 40; y++) for (let a = 0; a < 10; a++) { const ang = (a / 10) * TAU; v.set(Math.round(Math.cos(ang) * 1.6), y, Math.round(Math.sin(ang) * 1.6) - 1, y % 2 ? 0xf0a8b8 : 0xe890a8); }
    v.line([0, 22, -1], [-6, 18, -1], 0xe890a8, 0.8); v.line([0, 22, -1], [6, 18, -1], 0xe890a8, 0.8);
    w.add(voxMesh(v));
    const lung = (sx) => { const lv = new Vox(); lv.sphere(0, 0, 0, 6.5, (x, y, z) => (hash(x * 3 + y * 5 + z * 7) < 0.5 ? 0xff8ab0 : 0xff9ec0), 0, 1.45); const m = voxMesh(lv); const g = new THREE.Group(); g.add(m); g.position.set(sx * 7.5, 19, -1); w.add(g); return g; };
    O.lungL = lung(-1); O.lungR = lung(1);
    // diaphragm: a red dome under the lungs (pivot so it can flatten and drop)
    const dv = new Vox(); for (let x = -16; x <= 16; x++) for (let z = -5; z <= 3; z++) { const y = Math.round(4 * Math.cos((x / 16) * Math.PI / 2)); for (let k = 0; k < 2; k++) dv.set(x, y - k, z, (x + z) % 3 ? 0xd8322a : 0xe84a3a); }
    O.dia = voxMesh(dv); O.diaG = new THREE.Group(); O.diaG.add(O.dia); O.diaG.position.set(0, 8, -1); w.add(O.diaG);
    // voice box with a flap
    const lb = new Vox(); lb.box(-3, 0, -3, 3, 3, 1, (x, y, z) => (Math.abs(x) < 2 && z > -2 ? null : 0xc77dff)); O.larynx = voxMesh(lb); O.larynx.position.set(0, 39, 0); w.add(O.larynx);
    const fl = new Vox(); fl.box(0, 0, -2, 0, 4, 2, 0xffd23f, 1.2); O.flap = new THREE.Group(); const fm = voxMesh(fl); fm.position.set(0, 0, 0); O.flap.add(fm); O.flap.position.set(-2, 40.5, -0.5); w.add(O.flap);
    O.air = vxParticles(w, 120, 0xbff4ff, 1.5, 0.5);
    O.twitch = vxParticles(w, 40, 0xffd23f, 2.2, 0.45);
  }
  // ------------------------------------------------------------ pond
  function tadpole(scale) {
    const g = new THREE.Group(), v = new Vox();
    v.sphere(0, 0, 0, 3.4, (x, y) => (y > 1 ? 0x4a5a3a : y < -1 ? 0x8a9a6a : 0x5a6a44), 0, 0.85);
    for (const sz of [-1, 1]) { v.box(2, 1, sz * 3, 3, 2, sz * 3, 0x111111); v.set(3, 2, sz * 3, 0xffffff); }
    v.box(3, -1, -1, 3, -1, 1, 0x2a3020);
    const body = voxMesh(v, { size: scale }); g.add(body);
    const tv = new Vox(); for (let k = 0; k < 10; k++) tv.box(-k, -Math.round(2 - k * 0.15), 0, -k, Math.round(2 - k * 0.15), 0, k < 2 ? 0x5a6a44 : 0x9aaa7a);
    const tail = new THREE.Group(); tail.add(voxMesh(tv, { size: scale, shadow: false })); tail.position.x = -3 * scale; g.add(tail);
    const gills = []; for (const sz of [-1, 1]) { const gv = new Vox(); for (let k = 0; k < 4; k++) gv.box(0, k - 1, 0, 0, k - 1, sz * (2 + (k % 2)), 0xff7fae, 1.1); const gm = new THREE.Group(); gm.add(voxMesh(gv, { size: scale })); gm.position.set(-0.5 * scale, 0, sz * 3 * scale); g.add(gm); gills.push(gm); }
    return { g, tail, gills };
  }
  function buildPond() {
    const w = world('pond', new THREE.Group()); w.position.copy(PD);
    const v = new Vox();
    for (let x = -40; x <= 40; x++) for (let z = -26; z <= 26; z++) { const h = Math.round(Math.sin(x * 0.2) * Math.cos(z * 0.2) * 1.5); for (let y = -4; y <= h; y++) v.set(x, y, z, y === h ? (hash(x * 3 + z) < 0.15 ? 0x8a8f99 : hash(x + z * 7) < 0.5 ? 0x5a4a30 : 0x4a3e28) : 0x3a3020); }
    for (let i = 0; i < 16; i++) { const x = Math.round(lerp(-38, 38, H1(i, 1))), z = Math.round(lerp(-24, -6, H1(i, 2))), h = 8 + Math.round(H1(i, 3) * 14); for (let y = 1; y < h; y++) v.set(x + Math.round(Math.sin(y * 0.4)), y, z, y % 3 ? 0x3a8a3a : 0x4aa04a); }
    w.add(voxMesh(v));
    const pads = new Vox(); for (const [x, z] of [[-10, -6], [12, 4], [24, -10], [-26, 8]]) for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) if (dx * dx + dz * dz <= 16 && !(dx > 0 && Math.abs(dz) < 1)) pads.set(x + dx, 30, z + dz, (dx + dz) % 3 ? 0x4aa04a : 0x3a8a3a);
    pads.sphere(12, 32, 4, 1.4, 0xff9ad0, 0.8);
    w.add(voxMesh(pads, { shadow: true }));
    O.water = new THREE.Mesh(new THREE.BoxGeometry(84, 30, 56), new THREE.MeshStandardMaterial({ color: 0x3a9a8a, transparent: true, opacity: 0.12, depthWrite: false })); O.water.position.set(0, 15, 0); w.add(O.water); VX.noDepth.push(O.water);
    O.hero = tadpole(0.7); O.hero.g.position.set(0, 10, 4); w.add(O.hero.g);
    O.pack = []; for (let i = 0; i < 9; i++) { const tp = tadpole(0.4); w.add(tp.g); O.pack.push(tp); }
    O.flow = vxParticles(w, 90, 0xbff4ff, 1.4, 0.35);
    O.pbub = vxParticles(w, 60, 0xdff8ff, 1.0, 0.4);
  }

  // ------------------------------------------------------------ hiccups
  const hicAt = (t) => { let last = -9; for (const h of HICS) if (h <= t) last = h; return last; };
  const jolt = (t, t0) => { const lt = t - t0; return lt >= 0 && lt < 0.35 ? Math.sin((lt / 0.35) * Math.PI) : 0; };
  function animFarm(t, o = {}) {
    O.blades.rotation.z = t * 1.5;
    const age = o.age ?? 0, h = hicAt(t), j = jolt(t, h);
    for (const [c, on] of [[O.young, age < 0.5], [O.old, age >= 0.5]]) {
      c.root.visible = on; if (!on) continue;
      c.root.position.set(0, 1 + j * 1.6, 4); c.root.rotation.set(0, o.rotY ?? 0.35, 0);
      c.pose({ armL: [-0.3 * j, 0, -0.2 - j * 0.6], armR: [-0.3 * j, 0, 0.2 + j * 0.6], head: [-0.3 * j, 0, 0], open: j > 0.2, hips: [0, 0, 0] });
    }
    // a puff when he ages
    if (o.ageAt) burst(O.puff, t, o.ageAt, v3(0, 5, 4), { speed: 10, grav: -2, life: 0.8, up: 0.5, scale: 1.5 }); else O.puff.userData.count(0);
    riseField(O.leaves, t, [-26, 26, -20, 20, 2, 26], 0.6, { speed: 1.5, size: 0.4, wobble: 3 });
  }
  function hicBubbles(ctx, t, from) {
    for (const h of HICS) {
      const lt = t - h; if (lt < 0 || lt > 0.9) continue;
      const [x, y, z] = project(from); if (z > 1) continue;
      const k = pop(t, h, 0.2) * (1 - prog(t, h + 0.6, h + 0.9));
      const side = (HICS.indexOf(h) % 2 ? 1 : -1);
      ctx.save(); ctx.translate(x + side * 160, y - 140 - lt * 120); ctx.rotate(side * 0.12); ctx.scale(k, k);
      ctx.fillStyle = UI.ink; ctx.beginPath(); ctx.roundRect(-120, -64, 240, 128, 40); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-112, -72, 224, 128, 36); ctx.fill();
      gameText(ctx, 'HIC!', 0, -6, 76, '#ff4d6d', { depth: 4, shine: false });
      ctx.restore();
    }
  }

  // ------------------------------------------------------------ body + pond per frame
  function animBody(t) {
    const tw = T.twitches, g = T.gulp, sl = T.slams;
    const drop = rise(t, tw - 0.05, tw + 0.15) * fall(t, sl + 0.2, sl + 0.8) + jolt(t, T.hic) * 0.6;
    O.diaG.position.y = 8 - drop * 3; O.diaG.scale.set(1, lerp(1, 0.35, drop), 1);
    O.dia.userData.solid.material.emissive = new THREE.Color(0xff6040); O.dia.userData.solid.material.emissiveIntensity = (Math.sin(t * 30) * 0.5 + 0.5) * rise(t, tw - 0.1, tw + 0.05) * fall(t, tw + 0.5, tw + 0.8) * 0.8 + jolt(t, T.hic) * 0.8;
    const inflate = 1 + 0.14 * (rise(t, g - 0.1, g + 0.3) * fall(t, sl + 0.4, sl + 1.2) + jolt(t, T.hic));
    O.lungL.scale.setScalar(inflate); O.lungR.scale.setScalar(inflate);
    const shut = rise(t, sl - 0.02, sl + 0.06) * fall(t, sl + 1.0, sl + 1.3) + jolt(t, T.hic);
    O.flap.rotation.z = lerp(0, -Math.PI / 2, clamp(shut));
    // air rushing in on the gulp
    const airK = rise(t, g - 0.15, g + 0.1) * fall(t, sl, sl + 0.1);
    for (let i = 0; i < 120; i++) { const lt = ((t * 2.2 + H1(i, 1)) % 1); const side = i % 2 ? 1 : -1; const p = lt < 0.6 ? [Math.sin(i) * 0.6, lerp(46, 22, lt / 0.6), 0] : [lerp(0, side * 7, (lt - 0.6) / 0.4), lerp(22, 18, (lt - 0.6) / 0.4), 0]; O.air.userData.put(i, p, [0, 0, 0], 0.8); }
    O.air.userData.count(airK > 0.05 ? 120 : 0);
    if (t > tw - 0.1 && t < tw + 1) burst(O.twitch, t, tw, v3(0, 8, 2), { speed: 20, grav: 6, life: 0.8, up: 0.2, flat: 0.4 }); else O.twitch.userData.count(0);
  }
  function animPond(t) {
    const H = O.hero, pump = 0.5 + 0.5 * Math.sin(t * 5);
    H.g.position.set(Math.sin(t * 0.5) * 2, 10 + Math.sin(t * 1.3) * 0.6, 4); H.g.rotation.set(0, 0.5 + Math.sin(t * 0.4) * 0.2, 0);
    H.tail.rotation.y = Math.sin(t * 9) * 0.5;
    H.gills.forEach((gm, i) => gm.rotation.x = (i ? 1 : -1) * pump * 0.4);
    O.pack.forEach((p, i) => { const a = t * (0.3 + H1(i, 1) * 0.3) + i * 0.7, r = 14 + H1(i, 2) * 14; p.g.position.set(Math.cos(a) * r, 6 + H1(i, 3) * 16 + Math.sin(t + i) * 1, Math.sin(a) * r * 0.6 - 4); p.g.rotation.set(0, -a - Math.PI / 2, 0); p.tail.rotation.y = Math.sin(t * 11 + i) * 0.6; });
    // water in through the mouth, out past the gills
    const hp = H.g.position; let i = 0;
    for (; i < 90; i++) { const lt = ((t * 1.6 + H1(i, 1)) % 1), side = i % 2 ? 1 : -1; const loc = lt < 0.4 ? v3(lerp(8, 2.4, lt / 0.4), -0.6, (H1(i, 2) - 0.5) * 1.2) : v3(lerp(0, -4, (lt - 0.4) / 0.6), -0.3 + (H1(i, 3) - 0.5), side * lerp(1.6, 6, (lt - 0.4) / 0.6)); const wp = H.g.localToWorld(loc.clone()).sub(PD); O.flow.userData.put(i, [wp.x, wp.y, wp.z], [0, 0, 0], 0.7); }
    O.flow.userData.count(90);
    riseField(O.pbub, t, [-38, 38, -24, 24, 0, 30], 0.6, { speed: 3, size: 0.5 });
    void hp;
  }

  VXKIT.build = () => {
    const q = (s) => cue(s);
    Object.assign(T, {
      hiccupped: q('hiccupped'), sixty: q('sixty-eight'), straight: q('Straight'), charles: q('Charles Osborne'), y1922: q('1922'), stop: q("didn't stop"), y1990: q('1990'),
      about: q('About'), million: q('million'), hics: q('hics'), what: q('So what'), muscle: q('The muscle'), lungs: q('lungs'), diaphragm: q('diaphragm'), twitches: q('twitches'),
      gulp: q('gulp'), voice: q('voice box'), slams: q('slams'), hic: q('Hic!'), why: q('But why'), scientists: q('Scientists think'), leftover: q('leftover'), ancestors: q('ancestors'),
      water: q('breathed water'), tadpoles: q('Tadpoles'), same: q('same move'), push: q('push water'), gills: q('gills'), every: q('So every'), echo: q('echo'), millions: q('millions'),
      charles2: q('Charles just'), years2: q('sixty-eight years#2'),
    });
    HICS = [T.hiccupped, T.sixty + 0.2, T.straight + 0.1];
    for (let x = T.charles; x < T.what - 0.3; x += 0.85) HICS.push(x);
    HICS.push(T.charles2 + 0.1, T.years2 - 0.2, T.years2 + 0.5);
    for (let x = T.years2 + 1.2; x < DURATION; x += 1.1) HICS.push(x);
    HICS.sort((a, b) => a - b);
    buildFarm(); buildBody(); buildPond();
  };

  // ------------------------------------------------------------ HUD
  const hicCount = (t) => { const k = rise(t, T.charles, T.hics + 0.2); return Math.round(lerp(0, 400000000, Math.pow(k, 2.2))); };
  const yearAt = (t) => Math.round(lerp(1922, 1990, rise(t, T.y1922, T.y1990 + 0.3)));
  VXKIT.hud = (ctx, st, t) => {
    const h = st.hud; if (!h || h.show <= 0.01) return;
    ctx.save(); ctx.globalAlpha = h.show;
    chip(ctx, 'YEAR', String(h.year ?? yearAt(t)), 50, 170, { w: 300, h: 120, size: 62 });
    chip(ctx, 'HICS', (h.count ?? hicCount(t)).toLocaleString('en-US'), W - 520, 170, { w: 470, h: 120, size: 54, color: '#ff7fae' });
    ctx.restore();
  };

  // ------------------------------------------------------------ scenes
  const farmBase = { world: 'farm', bg: ['#5d9cff', '#ffe6b8'], hemi: [0xfff0d8, 0x5a6a48, 0.85], sun: { dir: v3(0.5, 1, 0.6), color: 0xffe8c8, i: 2.0 }, shadowAt: FM, shadowR: 40, exposure: 0.8, bloom: 0.5, sat: 1.1 };
  const sepia = { tint: 0xffe0b0, sat: 0.55 };
  const hookCam = (t) => camAt(FM, [22 + t * 0.4, 14, 40], [0, 6, 4]);
  const headOf = (c) => c.head.localToWorld(v3(0, 3, 0));

  VXKIT.scenes.hook = {
    frame(sc, t) {
      animFarm(t);
      const h = hicAt(t);
      return { ...farmBase, cam: hookCam(t), focus: at(FM, 0, 6, 4), aperture: 14, shake: jolt(t, h) * 0.5 };
    },
    ui(ctx, sc, t) { hicBubbles(ctx, t, headOf(O.young)); slam(ctx, '68 YEARS', t, T.sixty, { y: 540, size: 160, until: T.straight }); slam(ctx, 'STRAIGHT.', t, T.straight, { y: 540, size: 150, color: '#ff4d6d', until: sc.T.end + 0.1 }); },
    sfx(sc, S) { S('farm', 0, { gain: -16 }); for (const h of HICS) if (h < sc.T.end) S('hicS', h, { gain: -8 }); S('stamp', T.sixty, { gain: -12 }); S('stamp', T.straight, { gain: -10 }); },
    review: (sc) => [0.5, T.sixty + 0.3, T.straight + 0.3],
  };

  VXKIT.scenes.years = {
    frame(sc, t) {
      const ageAt = lerp(T.y1922, T.y1990, 0.55), age = t > ageAt ? 1 : 0;
      animFarm(t, { age, ageAt });
      const h = hicAt(t);
      const cam = camPath(t, [[0, camAt(FM, [12, 9, 26], [0, 7, 4])], [T.y1922, camAt(FM, [30, 18, 50], [0, 6, 4])], [T.stop, camAt(FM, [-14, 10, 30], [0, 7, 4])], [T.about, camAt(FM, [10, 26, 56], [0, 4, 4])]], 0.9);
      const old = rise(t, T.charles, T.y1922 + 0.2) * fall(t, T.stop - 0.2, T.y1990);
      return { ...farmBase, cam, focus: at(FM, 0, 6, 4), aperture: 12, tint: lerpCol(0xffffff, sepia.tint, old), sat: lerp(1.1, sepia.sat, old), shake: jolt(t, h) * 0.4, hud: { show: rise(t, T.y1922 - 0.3, T.y1922) } };
    },
    ui(ctx, sc, t) {
      hicBubbles(ctx, t, headOf(t > lerp(T.y1922, T.y1990, 0.55) ? O.old : O.young));
      pin3d(ctx, at(FM, 0, 10, 4), 'CHARLES OSBORNE', t, T.charles, { side: 1, dx: 60, dy: -230, color: '#ffd23f', until: T.stop });
      slam(ctx, '400,000,000', t, T.million - 0.1, { y: 560, size: 120, color: '#ff7fae', until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); for (const h of HICS) if (h >= sc.T.at && h < sc.T.end) S('hicS', h, { gain: -10 }); S('flip', T.y1922, { gain: -12, dur: 2 }); S('poof', lerp(T.y1922, T.y1990, 0.55), { gain: -10 }); S('stamp', T.y1990, { gain: -12 }); S('riser', T.about - 0.2, { gain: -14, dur: 1.2 }); S('ding', T.million, { gain: -8 }); },
    review: (sc) => [T.charles + 0.3, T.y1922 + 0.4, T.y1990 + 0.3, T.million + 0.4],
  };

  const bodyBase = { world: 'body', bg: ['#1a1440', '#3b2a7a'], bgGlow: 0.4, hemi: [0xffe8f0, 0x40305a, 0.85], sun: { dir: v3(0.3, 0.8, 1), color: 0xfff0e8, i: 1.9 }, shadowAt: BD, shadowR: 45, exposure: 0.7, bloom: 0.5 };
  VXKIT.scenes.body = {
    frame(sc, t) {
      animBody(t);
      const cam = camPath(t, [[0, camAt(BD, [20, 30, 120], [0, 24, 0])], [T.diaphragm - 0.3, camAt(BD, [12, 18, 80], [0, 12, 0])], [T.gulp - 0.3, camAt(BD, [14, 34, 96], [0, 28, 0])], [T.voice - 0.2, camAt(BD, [8, 44, 50], [0, 40, 0])], [T.hic - 0.15, camAt(BD, [18, 30, 110], [0, 26, 0]), 0.3]]);
      const j = jolt(t, T.hic);
      return { ...bodyBase, cam, focus: cam.look, aperture: 10, shake: j * 1.2 + rise(t, T.twitches - 0.05, T.twitches + 0.1) * fall(t, T.twitches + 0.4, T.twitches + 0.7) * 0.4, invert: t > T.hic && t < T.hic + 0.05 ? 1 : 0 };
    },
    ui(ctx, sc, t) {
      slam(ctx, 'WHAT IS A HICCUP?', t, T.what, { y: 540, size: 100, until: T.muscle });
      pin3d(ctx, at(BD, 12, 10, 3), 'DIAPHRAGM', t, T.diaphragm, { side: 1, dx: 40, dy: 200, color: '#ff4d6d', until: T.gulp });
      badge(ctx, 'TWITCH!', t, T.twitches, { y: 540, bg: '#ff4d6d', edge: '#a3173a', until: T.gulp - 0.05, size: 120, rot: 0.06 });
      badge(ctx, 'GULP!', t, T.gulp, { y: 540, bg: '#4db8ff', edge: '#1f6fb5', until: T.voice - 0.1, size: 120 });
      pin3d(ctx, at(BD, 3, 40, 2), 'VOICE BOX', t, T.voice, { side: 1, dx: 40, dy: -160, color: '#c77dff', until: T.hic });
      badge(ctx, 'SLAM!', t, T.slams, { y: 1560, bg: '#ffd23f', edge: '#c8901a', until: T.hic - 0.05, size: 110, rot: -0.06 });
      slam(ctx, 'HIC!', t, T.hic, { y: 560, size: 220, color: '#ff4d6d', until: sc.T.end + 0.1 });
      speedLines(ctx, t, fall(t, T.hic, T.hic + 0.4) * (t > T.hic ? 1 : 0), { alpha: 0.6 });
    },
    sfx(sc, S) { S('whooshDown', sc.T.at - 0.1); S('stamp', T.what + 0.05, { gain: -14 }); S('pin', T.diaphragm); S('twang', T.twitches, { gain: -8 }); S('gulpS', T.gulp, { gain: -6 }); S('pin', T.voice); S('slamS', T.slams, { gain: -6 }); S('hicS', T.hic, { gain: -4 }); S('boom', T.hic + 0.02, { gain: -12 }); },
    review: (sc) => [T.what + 0.3, T.twitches + 0.2, T.gulp + 0.3, T.slams + 0.2, T.hic + 0.15],
  };

  const pondBase = { world: 'pond', bg: ['#3fa8a0', '#0a2a30'], bgGlow: 0.2, hemi: [0xbff4e8, 0x203a30, 0.85], sun: { dir: v3(0.3, 1, 0.5), color: 0xe8fff0, i: 1.7 }, shadowAt: PD, shadowR: 45, exposure: 0.85, bloom: 0.6, tint: 0xd8fff0 };
  VXKIT.scenes.pond = {
    frame(sc, t) {
      animPond(t);
      const hp = O.hero.g.position.clone().add(PD);
      const cam = camPath(t, [[0, camAt(PD, [0, 50, 70], [0, 20, 0])], [T.ancestors - 0.3, camAt(PD, [20, 16, 60], [0, 10, 0])], [T.tadpoles - 0.2, { pos: hp.clone().add(v3(10, 8, 34)), look: hp.clone(), fov: 38 }], [T.push - 0.2, { pos: hp.clone().add(v3(6, 10, 27)), look: hp.clone(), fov: 38 }]]);
      return { ...pondBase, cam: drift(cam, t, 0.8), focus: hp, aperture: 12 };
    },
    ui(ctx, sc, t) {
      slam(ctx, 'BUT WHY?', t, T.why, { y: 540, size: 150, until: T.scientists });
      badge(ctx, 'A LEFTOVER', t, T.leftover, { y: 540, bg: '#8a7dff', edge: '#4b3fb5', until: T.tadpoles - 0.1, size: 110 });
      pin3d(ctx, O.hero.g.localToWorld(v3(0, 2.5, 0)), 'TADPOLE', t, T.tadpoles, { side: 1, dx: 40, dy: -200, color: '#7dff8a', until: T.gills - 0.2 });
      badge(ctx, 'SAME MOVE', t, T.same, { y: 1560, bg: '#ffd23f', edge: '#c8901a', until: T.gills, size: 100 });
      pin3d(ctx, O.hero.gills[1].localToWorld(v3(0, 0, 2)), 'GILLS', t, T.gills - 0.1, { side: 1, dx: 40, dy: 150, color: '#ff7fae', until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('stamp', T.why, { gain: -14 }); S('bubbles', T.scientists, { gain: -10 }); S('pin', T.leftover); S('pin', T.tadpoles); S('gulpS', T.same, { gain: -10 }); S('pin', T.gills); },
    review: (sc) => [T.why + 0.3, T.leftover + 0.3, T.same + 0.3, T.gills + 0.3],
  };

  VXKIT.scenes.echo = {
    frame(sc, t) {
      animPond(t);
      const hp = O.hero.g.position.clone().add(PD);
      const k = rise(t, sc.T.at, sc.T.end);
      const cam = { pos: hp.clone().add(v3(4, lerp(9, 60, k), lerp(15, 30, k))), look: hp.clone().add(v3(0, lerp(0, 22, k), 0)), fov: 38 };
      return { ...pondBase, cam, focus: hp, aperture: 10, bloom: 0.8 };
    },
    ui(ctx, sc, t) {
      const [cx, cy] = project(O.hero.g.position.clone().add(PD));
      for (let i = 0; i < 5; i++) { const lt = ((t - sc.T.at) * 0.8 + i / 5) % 1; ctx.save(); ctx.globalAlpha = (1 - lt) * 0.8 * rise(t, T.echo - 0.3, T.echo); ctx.strokeStyle = '#7ff0ff'; ctx.lineWidth = 10 * (1 - lt) + 2; ctx.beginPath(); ctx.arc(cx, cy, 60 + lt * 700, 0, TAU); ctx.stroke(); ctx.restore(); }
      badge(ctx, 'A TINY ECHO', t, T.echo - 0.1, { y: 540, bg: '#4db8ff', edge: '#1f6fb5', until: T.millions, size: 110 });
      slam(ctx, 'MILLIONS OF YEARS', t, T.millions, { y: 540, size: 100, color: '#7ff0ff', until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('echoS', T.echo - 0.1, { gain: -8 }); S('riser', T.millions - 0.4, { gain: -14, dur: 1 }); },
    review: (sc) => [T.echo + 0.3, T.millions + 0.4],
  };

  VXKIT.scenes.end = {
    frame(sc, t) {
      animFarm(t, { age: t < DURATION - 0.6 ? 1 : 0 });
      const k = rise(t, sc.T.at, DURATION - 0.05), h = hicAt(t);
      const cam = camLerp(camAt(FM, [14, 10, 30], [0, 7, 4]), hookCam(0), ease.inOutSine(k));
      return { ...farmBase, cam, focus: at(FM, 0, 6, 4), aperture: 14, shake: jolt(t, h) * 0.5, hud: { show: fall(t, sc.T.at + 1, sc.T.at + 1.4), year: 1990, count: 400000000 } };
    },
    ui(ctx, sc, t) { hicBubbles(ctx, t, headOf(O.old)); slam(ctx, '68 YEARS', t, T.years2 - 0.3, { y: 540, size: 160, until: DURATION + 1 }); },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); for (const h of HICS) if (h >= sc.T.at - 0.05) S('hicS', h, { gain: -9 }); S('stamp', T.years2 - 0.3, { gain: -10 }); },
    review: (sc) => [T.charles2 + 0.3, T.years2 + 0.2, DURATION - 0.05],
  };
})();
