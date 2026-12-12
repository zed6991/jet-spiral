// "Your Stomach Growl Isn't Hunger" (shorts/stomach-growl): voxel game diorama.
// Worlds: room   a kitchen: a blocky person with a growling belly next to a fridge and an empty plate
//         gut    a belly-shaped tray holding a cut-open stomach and a long winding intestine tube (instanced half-rings along a
//                path). The migrating motor complex is a squeeze wave that runs along the path (front(t) in 0-1); crumbs, green
//                bacteria, gas bubbles and liquid ride just ahead of it; a tiny janitor crew with brooms follows the wave
'use strict';

(() => {
  const RM = v3(0, 0, 0), GU = v3(400, 0, 0);
  const T = {}, O = {};
  const NSEG = 260;
  const SEG0 = new THREE.Color(0xf2809e), SEG1 = new THREE.Color(0xb0203e), SEGC = new THREE.Color();

  // ------------------------------------------------------------ the gut path (local to the gut world, y = 0 plane)
  const PATH = [];
  function buildPath() {
    const raw = [v3(6, 0, -16), v3(10, 0, -12), v3(12, 0, -8)];
    const rows = [-6, -1.5, 3, 7.5, 12];
    rows.forEach((z, i) => { const l = i % 2 ? 12 : -14, r = i % 2 ? -14 : 12; raw.push(v3(r * 0.95, 0, z - 1.2), v3(l, 0, z)); if (i < rows.length - 1) raw.push(v3(l + (i % 2 ? 2 : -2), 0, z + 2.25)); });
    raw.push(v3(-2, 0, 16), v3(-2, 0, 21));
    const pts = []; for (let i = 0; i < raw.length - 1; i++) for (let k = 0; k < 12; k++) pts.push(raw[i].clone().lerp(raw[i + 1], k / 12));
    pts.push(raw[raw.length - 1]);
    const smooth = pts.map((p, i) => { const a = pts[Math.max(0, i - 2)], b = pts[Math.min(pts.length - 1, i + 2)]; return p.clone().multiplyScalar(0.5).add(a.clone().add(b).multiplyScalar(0.25)); });
    const len = [0]; for (let i = 1; i < smooth.length; i++) len.push(len[i - 1] + smooth[i].distanceTo(smooth[i - 1]));
    const L = len[len.length - 1];
    for (let k = 0; k <= NSEG; k++) { const d = (k / NSEG) * L; let i = len.findIndex((x) => x >= d); i = Math.max(1, i); const u = (d - len[i - 1]) / Math.max(1e-6, len[i] - len[i - 1]); PATH.push(smooth[i - 1].clone().lerp(smooth[i], u)); }
  }
  function pathAt(s) { const f = clamp(s) * NSEG, i = Math.min(NSEG - 1, Math.floor(f)); return PATH[i].clone().lerp(PATH[i + 1], f - i); }
  function tangentAt(s) { const f = clamp(s) * NSEG, i = Math.min(NSEG - 1, Math.floor(f)); return PATH[i + 1].clone().sub(PATH[i]).normalize(); }
  const squeeze = (s, front) => { const d = s - front; return d > 0.03 || d < -0.06 ? 0 : d > 0 ? 1 - d / 0.03 : 1 + d / 0.06; };

  // ------------------------------------------------------------ room
  function buildRoom() {
    const w = world('room', new THREE.Group());
    const v = new Vox();
    v.box(-36, -1, -24, 36, 0, 24, (x, y, z) => ((x + z) % 2 ? 0xf4f0e8 : 0xd8d0c4));
    v.box(-36, 1, -24, 36, 40, -24, (x, y) => (y < 12 ? 0x8fd0c0 : 0xfff6e6)); v.box(-36, 12, -23, 36, 12, -23, 0xffffff);
    v.box(16, 1, -22, 28, 32, -12, 0xeef2f8); v.box(16, 20, -12, 28, 20, -12, 0xc8d0de); v.box(17, 22, -11, 17, 28, -11, 0x9aa3b8); v.box(17, 10, -11, 17, 18, -11, 0x9aa3b8);  // fridge
    v.box(-26, 1, -10, -26, 10, -10, 0x8a5a36); v.box(-14, 1, -10, -14, 10, -10, 0x8a5a36); v.box(-26, 1, 4, -26, 10, 4, 0x8a5a36); v.box(-14, 1, 4, -14, 10, 4, 0x8a5a36);
    v.box(-28, 11, -12, -12, 12, 6, 0xb07a4a);
    for (let a = 0; a < 24; a++) { const ang = a / 24 * TAU; v.set(-20 + Math.round(Math.cos(ang) * 4), 13, -3 + Math.round(Math.sin(ang) * 4), 0xffffff); } v.box(-22, 13, -5, -18, 13, -1, 0xf4f6fa);
    w.add(voxMesh(v));
    O.person = voxChar({ shirt: 0xff8a3d, pants: 0x2e3550, hair: 0x2a1a10 });
    O.personG = new THREE.Group(); O.personG.add(O.person.root); O.personG.scale.setScalar(1.5); O.personG.position.set(0, 0.5, 4); w.add(O.personG);
  }

  // ------------------------------------------------------------ gut
  function buildGut() {
    buildPath();
    const w = world('gut', new THREE.Group()); w.position.copy(GU);
    const v = new Vox();
    for (let x = -24; x <= 24; x++) for (let z = -24; z <= 26; z++) { const e = (x / 24) ** 2 + (z / 26) ** 2; if (e > 1) continue; for (let y = -5; y <= (e > 0.85 ? 1 : -3); y++) v.set(x, y, z, e > 0.85 ? (y === 1 ? 0xffb89a : 0xf29a80) : hash(x * 3 + z * 7) < 0.5 ? 0x7a2a4a : 0x6a2240); }
    w.add(voxMesh(v));
    const st = new Vox();
    for (let x = -8; x <= 12; x++) for (let z = -24; z <= -10; z++) for (let y = -3; y <= 3; y++) {
      const cx = lerp(-2, 8, (z + 24) / 14), e = ((x - cx) / (6 - (z + 24) * 0.15)) ** 2 + ((z + 17) / 7.5) ** 2 + (y / 3.5) ** 2;
      if (e > 1) continue; const wall = e > 0.55; if (!wall && y > -2) continue; if (y > 1) continue;
      st.set(x, y, z, wall ? (hash(x + y * 3 + z * 5) < 0.5 ? 0xff8aa8 : 0xf27a98) : 0xd85a7a);
    }
    O.stomach = voxMesh(st); w.add(O.stomach);
    const r = new Vox();
    for (let y = -3; y <= 3; y++) for (let z = -3; z <= 3; z++) { const d = Math.hypot(y, z); if (d > 3.2 || d < 2.0 || y > 1) continue; r.set(0, y, z, (y + z) % 2 ? 0xffffff : 0xe8e8e8); }
    O.seg = voxInstanced(r, NSEG, { size: 0.42, jitter: 0.04 }); O.seg.userData.n = NSEG; tintParticles(O.seg, [0xf2809e]); w.add(O.seg);
    O.crumbs = vxParticles(w, 50, 0xb07a3a, 0, 0.6); O.crumbs.userData.parts.forEach((p) => (p.material = p.material.clone()));
    tintParticles(O.crumbs, [0xb07a3a, 0xd8a050, 0x8a5a2a]);
    O.bugs = vxParticles(w, 30, 0x7dff8a, 1.6, 0.55);
    O.gas = vxParticles(w, 40, 0xffffff, 1.6, 0.6);
    O.liquid = vxParticles(w, 40, 0x4db8ff, 1.2, 0.45);
    O.food = vxParticles(w, 70, 0xffd23f, 0, 0.9); tintParticles(O.food, [0xffd23f, 0xff8a3d, 0x7dff8a, 0xff4d6d, 0xf4e0b0]);
    O.crew = [0, 1, 2].map(() => { const c = voxChar({ size: 0.2, shirt: 0xff8a1e, pants: 0x2e3550, hat: (h) => h.box(-4, 7, -4, 3, 9, 3, 0xffd23f), badgeCol: 0xffffff }); const g = new THREE.Group(); g.add(c.root); w.add(g);
      const b = new Vox(); b.box(0, 0, 0, 0, 14, 0, 0x8a5a36); b.box(-2, -3, 0, 2, 0, 0, 0xffd23f); const broom = voxMesh(b, { size: 0.18 }); broom.position.set(0.35, 0.4, 0.5); broom.rotation.x = 0.7; c.armR.add(broom); return { c, g }; });
    O.bag = new THREE.Group(); const bg = new Vox(); bg.sphere(0, 2, 0, 2.2, 0x2a2a35); bg.box(-1, 4, -1, 1, 5, 1, 0x3a3a45); bg.set(0, 6, 0, 0xffd23f); O.bag.add(voxMesh(bg, { size: 0.5 })); w.add(O.bag);
  }
  function animGut(t, front, o = {}) {
    for (let k = 0; k < NSEG; k++) {
      const s = k / NSEG, p = PATH[k], tg = tangentAt(s), q = squeeze(s, front) * (o.amp ?? 1);
      O.seg.userData.put(k, [p.x, p.y, p.z], [0, Math.atan2(-tg.z, tg.x), 0], [1.45, 1 - 0.55 * q, 1 - 0.55 * q]);
      SEGC.copy(SEG0).lerp(SEG1, q); for (const pt of O.seg.userData.parts) pt.setColorAt(k, SEGC);
    }
    O.seg.userData.count(NSEG); for (const pt of O.seg.userData.parts) pt.instanceColor.needsUpdate = true;
    O.stomach.scale.set(1 - 0.12 * bump(front, -0.06, 0.04), 1, 1 - 0.12 * bump(front, -0.06, 0.04));
    // stuff riding ahead of the wave: rest position s0, pushed to front + lead once the wave reaches it
    const ride = (ps, n, seed, lead, k = 1, y = 0.2) => {
      const cnt = Math.round(n * k);
      for (let i = 0; i < cnt; i++) {
        const s0 = (o.restMin ?? 0.02) + H1(i, seed) * ((o.restMax ?? 0.9) - (o.restMin ?? 0.02)), pushed = front + lead + H1(i, seed + 1) * 0.015 > s0 && front > s0 - 0.02;
        const s = pushed ? front + lead + H1(i, seed + 1) * 0.015 : s0, p = pathAt(Math.min(s, 1.06)), tg = tangentAt(s);
        const side = (H1(i, seed + 2) - 0.5) * 1.6;
        ps.userData.put(i, [p.x - tg.z * side, y + H1(i, seed + 3) * 0.6 + (s > 1 ? -(s - 1) * 60 : 0), p.z + tg.x * side], [t + i, i, 0], s > 1.04 ? 0 : 1);
      }
      ps.userData.count(cnt);
    };
    ride(O.crumbs, 50, 1, 0.02, o.crumbs ?? 1); ride(O.bugs, 30, 5, 0.025, o.bugs ?? 1, 0.4 + Math.sin(t * 6) * 0.2);
    ride(O.gas, 40, 9, 0.03, o.gas ?? 0, 0.5); ride(O.liquid, 40, 13, 0.02, o.gas ?? 0, -0.3);
    const fk = o.food ?? 0, fc = Math.round(70 * fk);
    for (let i = 0; i < fc; i++) { const s = 0.3 + (i / 70) * 0.25, p = pathAt(s), tg = tangentAt(s), side = (H1(i, 21) - 0.5) * 1.4; O.food.userData.put(i, [p.x - tg.z * side, 0.2 + H1(i, 22) * 0.8, p.z + tg.x * side], [i, i * 2, 0], 1); }
    O.food.userData.count(fc);
    O.crew.forEach(({ c, g }, k) => { const s = clamp(front - 0.035 - k * 0.018, 0.002, 0.995), p = pathAt(s), tg = tangentAt(s); g.position.set(p.x, -0.9, p.z); g.rotation.y = Math.atan2(tg.x, tg.z); c.walk(t * 10 + k * 2, 0.8, { armR: [-0.9 + Math.sin(t * 10 + k) * 0.5, 0, 0.2] }); g.visible = o.crew !== false && front > 0.01; });
    const bk = o.bag ?? 0, bp = pathAt(Math.min(1, front + 0.02)); O.bag.position.set(bp.x, 0.2 - Math.max(0, front - 1) * 40, bp.z); O.bag.visible = bk > 0 && front < 1.3; O.bag.scale.setScalar(bk + 0.001);
  }
  const waveFront = (t, a, b) => lerp(-0.02, 1.08, inv(a, b, t));

  VXKIT.build = () => {
    const q = (s) => cue(s);
    Object.assign(T, {
      growl: q('That growl'), food: q('for food'), crew: q('cleaning crew'), two: q('two hours'), meal: q('last meal'), sweep: q('a sweep'), wave1: q('A wave'),
      stomachW: q('at your stomach'), rolls: q('rolls all'), intestines: q('intestines'), crumbs: q('leftover crumbs'), bacteria: q('bacteria'), doctors: q('Doctors call'),
      mmc: q('migrating motor'), withFood: q('With food'), muffled: q('muffled'), empty: q("you're empty"), gas: q('gas and'), shoved: q('shoved'), rumble: q('Rumble'),
      still: q('If you'), back: q('comes back'), hour: q('hour and'), so: q('So the growl'), hunger: q("isn't hunger"), trash: q('the trash'),
    });
    buildRoom(); buildGut();
  };

  // ------------------------------------------------------------ looks
  const rmBase = { world: 'room', bg: ['#8fd0c0', '#fff6e6'], hemi: [0xfff6ea, 0x7a6a5a, 0.85], sun: { dir: v3(0.4, 1, 0.7), color: 0xfff2e0, i: 1.8 }, shadowAt: v3(0, 8, 0), shadowR: 40, exposure: 0.4, bloom: 0.3, bloomThr: 1.3, sat: 1.25 };
  const guBase = { world: 'gut', bg: ['#2a0a1e', '#6a1a40'], bgGlow: 0.4, hemi: [0xffe8f0, 0x40102a, 0.9], sun: { dir: v3(0.3, 1, 0.5), color: 0xfff0f0, i: 1.9 }, shadowAt: GU, shadowR: 40, exposure: 0.46, bloom: 0.4, bloomThr: 1.15, sat: 1.2 };
  const overCam = camAt(GU, [0, 82, 34], [0, 0, 1], 36);
  const hookCam = (t) => camAt(RM, [24, 30, 70], [0, 13, 0], 36);
  const belly = () => at(RM, 0, 0.5 + 12 * 0.5 * 1.5 * 0.6, 4 + 3);

  VXKIT.scenes.hook = {
    frame(sc, t) {
      const g = bump(t, T.growl, T.growl + 1.2);
      O.person.pose({ armL: [-0.8 * g - 0.2, 0, -0.5], armR: [-0.8 * g - 0.2, 0, 0.5], body: [0.2 * g, 0, 0], head: [0.3 * g, 0, 0], open: g > 0.3 });
      const zoom = rise(t, T.crew - 0.6, sc.T.end);
      const cam = camLerp(hookCam(t), camAt(RM, [2, 12, 14], [0, 10, 4], 36), ease.in(zoom));
      return { ...rmBase, cam: drift(cam, t, 0.4), focus: at(RM, 0, 12, 4), aperture: 9, shake: g > 0.5 ? 0.25 : 0 };
    },
    ui(ctx, sc, t) {
      const g = bump(t, T.growl - 0.1, T.food + 0.4);
      if (g > 0) { const [x, y] = project(belly()); ctx.save(); ctx.lineWidth = 12; ctx.lineCap = 'round'; for (let k = 0; k < 3; k++) { const r = 70 + k * 45 + ((t * 120) % 45); ctx.strokeStyle = `rgba(255,210,63,${g * (1 - k / 3)})`; for (const s of [1, -1]) { ctx.beginPath(); ctx.arc(x, y, r, s > 0 ? -0.6 : Math.PI - 0.6, s > 0 ? 0.6 : Math.PI + 0.6); ctx.stroke(); } } ctx.restore(); slam(ctx, 'GRRRR', t, T.growl, { y: 560, size: 150, color: '#ff8a3d', until: T.food + 0.3 }); }
      badge(ctx, 'NOT HUNGER', t, T.food + 0.2, { y: 560, bg: '#3a3f55', edge: '#16182a', size: 110, until: T.crew - 0.05 });
      slam(ctx, 'CLEANING CREW', t, T.crew - 0.05, { y: 560, size: 120, color: '#ffd23f', until: sc.T.end + 0.2 });
    },
    sfx(sc, S) { S('growlS', T.growl - 0.05, { gain: -2 }); S('buzz', T.food + 0.2, { gain: -16 }); S('whooshDown', T.crew - 0.3, { gain: -4 }); S('stamp', T.crew, { gain: -10 }); },
    review: () => [T.growl + 0.4, T.food + 0.4, T.crew + 0.3],
  };

  VXKIT.scenes.sweep = {
    frame(sc, t) {
      const front = t < T.wave1 ? -0.05 : waveFront(t, T.wave1, T.crumbs + 1.4);
      animGut(t, front, { amp: rise(t, T.wave1 - 0.2, T.wave1 + 0.2) });
      const cam = camPath(t, [[0, camAt(GU, [24, 60, 64], [0, 0, 0], 36)], [T.wave1 - 0.3, camAt(GU, [14, 38, 6], [6, 0, -14], 36), 0.6], [T.rolls, overCam, 1.2]]);
      return { ...guBase, cam: drift(cam, t, 0.4), focus: cam.look, aperture: 8 };
    },
    ui(ctx, sc, t) {
      const h = Math.min(2, rise(t, sc.T.at, T.meal + 0.4, ease.lin) * 2), mm = Math.round((h % 1) * 60);
      chip(ctx, 'SINCE LAST MEAL', `${Math.floor(h)}:${String(mm).padStart(2, '0')}`, 60, 170, { w: 440, h: 120, size: 60, color: '#ffd23f' });
      badge(ctx, 'SWEEP!', t, T.sweep - 0.05, { y: 560, bg: '#4db8ff', edge: '#1f6fb5', size: 130, until: T.rolls });
      const fp = pathAt(Math.max(0, Math.min(1, waveFront(t, T.wave1, T.crumbs + 1.4))));
      pin3d(ctx, at(GU, fp.x, 1, fp.z), 'THE WAVE', t, T.wave1 + 0.2, { side: 1, dx: 90, dy: -160, color: '#ff4d6d', until: T.crumbs - 0.1 });
      badge(ctx, 'CRUMBS + BACTERIA OUT', t, T.crumbs, { y: 560, bg: '#4dff8a', edge: '#1f9a4a', size: 76, until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('tick', T.two, { gain: -12 }); S('tick', T.meal, { gain: -12 }); S('broom', T.sweep, { gain: -8 }); S('squelch', T.wave1 + 0.1, { gain: -6 }); S('gurgle', T.rolls, { gain: -8 }); S('pin', T.crumbs); },
    review: () => [T.two + 0.2, T.wave1 + 0.4, T.rolls + 0.5, T.bacteria],
  };

  VXKIT.scenes.name = {
    frame(sc, t) {
      animGut(t, 0.62 + (t - sc.T.at) * 0.03, { amp: 0.8 });
      const cam = camLerp(camAt(GU, [-30, 50, 52], [0, 0, 0], 36), camAt(GU, [-20, 40, 44], [0, 0, 2], 36), rise(t, sc.T.at, sc.T.end));
      return { ...guBase, cam, focus: cam.look, aperture: 8 };
    },
    ui(ctx, sc, t) { slam(ctx, 'MIGRATING', t, T.mmc - 0.05, { y: 470, size: 130, color: '#ffd23f', until: sc.T.end + 0.1 }); slam(ctx, 'MOTOR COMPLEX', t, T.mmc + 0.3, { y: 640, size: 112, color: '#7ff0ff', rot: 0.03, until: sc.T.end + 0.1 }); },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('stamp', T.mmc, { gain: -10 }); S('stamp', T.mmc + 0.35, { gain: -12 }); },
    review: () => [T.mmc + 0.6],
  };

  VXKIT.scenes.loud = {
    frame(sc, t) {
      const full = fall(t, T.empty - 0.2, T.empty + 0.1), front = lerp(0.36, 0.5, inv(sc.T.at, sc.T.end, t));
      animGut(t, front, { food: full, crumbs: 0, bugs: 0, gas: 1 - full, restMin: 0.42, restMax: 0.62, crew: false, amp: lerp(0.5, 1.2, rise(t, T.shoved - 0.2, T.rumble)) });
      const p = pathAt(front), c = camAt(GU, [p.x + 8, 16, p.z + 14], [p.x - 2, 0, p.z], 36);
      const r = t > T.rumble ? 1 - prog(t, T.rumble, T.rumble + 0.6) : 0;
      return { ...guBase, cam: c, focus: at(GU, p.x - 2, 0, p.z), aperture: 9, shake: r * 0.9 };
    },
    ui(ctx, sc, t) {
      const full = fall(t, T.empty - 0.2, T.empty + 0.1), vol = lerp(0.15, 1, 1 - full) * (t > T.rumble - 0.1 ? 1 : 0.7);
      chip(ctx, 'VOLUME', '', 60, 170, { w: 420, h: 120 });
      for (let k = 0; k < 8; k++) { const on = k / 8 < vol; ctx.fillStyle = on ? (k > 5 ? '#ff4d6d' : k > 3 ? '#ffd23f' : '#4dff8a') : 'rgba(255,255,255,0.15)'; ctx.fillRect(100 + k * 44, 222, 34, 46); }
      badge(ctx, 'MUFFLED', t, T.muffled - 0.1, { y: 560, bg: '#8a7dff', edge: '#4b3fb5', size: 120, until: T.empty - 0.1 });
      badge(ctx, 'GAS + LIQUID', t, T.gas - 0.05, { y: 560, bg: '#4db8ff', edge: '#1f6fb5', size: 110, until: T.rumble - 0.1 });
      slam(ctx, 'RUMBLE!', t, T.rumble - 0.03, { y: 560, size: 170, color: '#ff8a3d', until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('whooshDown', sc.T.at - 0.1); S('muffledS', T.muffled - 0.1, { gain: -10 }); S('bubbles', T.gas, { gain: -6 }); S('growlS', T.rumble - 0.05, { gain: 0 }); },
    review: () => [T.muffled + 0.2, T.gas + 0.3, T.rumble + 0.2],
  };

  VXKIT.scenes.again = {
    frame(sc, t) {
      const front = waveFront(t, T.back - 0.4, sc.T.end + 0.8);
      animGut(t, front, { crumbs: 0.4, bugs: 0.5 });
      return { ...guBase, cam: drift(overCam, t, 0.5), focus: overCam.look, aperture: 8 };
    },
    ui(ctx, sc, t) {
      const loop = rise(t, sc.T.at, T.hour + 0.4) * 90;
      chip(ctx, 'NEXT SWEEP IN', `${Math.floor(loop / 60)}:${String(Math.round(loop % 60)).padStart(2, '0')}`, 60, 170, { w: 440, h: 120, size: 60, color: '#7ff0ff' });
      badge(ctx, 'AGAIN!', t, T.back - 0.05, { y: 560, bg: '#ff4d6d', edge: '#a3173a', size: 130, until: T.hour - 0.05 });
      badge(ctx, 'EVERY ~90 MIN', t, T.hour - 0.05, { y: 560, bg: '#ffd23f', edge: '#c8901a', size: 104, until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('alarm', T.back - 0.1, { gain: -12 }); S('squelch', T.back + 0.1, { gain: -8 }); S('tick', T.hour, { gain: -10 }); },
    review: () => [T.back + 0.3, T.hour + 0.3],
  };

  VXKIT.scenes.end = {
    frame(sc, t) {
      const front = lerp(0.82, 1.15, ease.inOutSine(rise(t, sc.T.at, T.trash + 0.6)));
      animGut(t, front, { crumbs: 0.3, bugs: 0.3, bag: rise(t, sc.T.at, sc.T.at + 0.3) });
      const p = pathAt(0.95), cam = camAt(GU, [p.x + 16, 24, p.z + 22], [p.x, 0, p.z - 2], 36);
      return { ...guBase, cam: camLerp(cam, overCam, ease.inOutSine(rise(t, T.trash + 0.3, DURATION))), focus: at(GU, p.x, 0, p.z), aperture: 9 };
    },
    ui(ctx, sc, t) { badge(ctx, 'NOT HUNGER', t, T.hunger - 0.1, { y: 560, bg: '#3a3f55', edge: '#16182a', size: 110, until: T.trash - 0.4 }); slam(ctx, 'TAKING OUT THE TRASH', t, T.trash - 0.35, { y: 560, size: 92, color: '#4dff8a', until: DURATION + 1 }); },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('bagS', sc.T.at + 0.2, { gain: -8 }); S('binS', T.trash + 0.1, { gain: -6 }); },
    review: () => [T.hunger + 0.2, T.trash + 0.3, DURATION - 0.05],
  };
})();
