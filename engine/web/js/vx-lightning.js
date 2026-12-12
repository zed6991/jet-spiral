// "The Man Struck by Lightning 7 Times" (shorts/lightning-man): voxel game diorama.
// Worlds: mount  a stormy mountain island: a lookout tower on the peak, a ridge path, a lake; Roy the park ranger
//         yard   a backyard with a house and a washing line where his wife hangs laundry
// Lightning bolts are jagged glowing voxel paths (with branches) built per strike; each hit gets a white flash, an
// inverted impact frame, a shake and a STRIKES counter tick, plus its own gag (toenail, eyebrows, shoulder, hair fire, ankle, fishing).
'use strict';

(() => {
  const MT = v3(0, 0, 0), YD = v3(300, 0, 0);
  const T = {}, O = {};
  const STRIKES = [];   // { t, target: () => Vector3 world, seed }

  // ------------------------------------------------------------ the mountain
  function buildMountain() {
    const w = world('mount', new THREE.Group());
    const v = new Vox(), R = 34, tops = new Map();
    const lake = (x, z) => Math.hypot(x + 15, z - 12) < 8;
    for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) {
      const a = Math.atan2(z, x), rr = R * (0.86 + 0.08 * Math.sin(a * 3 + 2) + 0.05 * Math.sin(a * 7));
      const d = Math.hypot(x, z) / rr; if (d > 1) continue;
      let top = Math.round(24 * Math.exp(-((x - 4) ** 2 + (z + 4) ** 2) / 170) + 2 * Math.sin(x * 0.3) * Math.cos(z * 0.25) + 1);
      if (lake(x, z)) top = 0;
      const bottom = -Math.round(6 + Math.pow(1 - d, 1.2) * 20 + hash(x * 13 + z * 7) * 3);
      tops.set(x + ',' + z, top);
      for (let y = bottom; y <= top; y++) {
        const dep = top - y, n = hash(x * 3.1 + y * 5.3 + z * 7.7);
        let c = dep < 1 ? (top > 17 ? (n < 0.5 ? 0x8b8f99 : 0x767a85) : n < 0.5 ? 0x5fae4a : 0x4f9a3e) : dep < 5 ? (n < 0.5 ? 0x7a5236 : 0x5f3f2b) : (n < 0.5 ? 0x6f7684 : 0x5a606d);
        if (lake(x, z) && dep < 1) c = 0x2f6fb8;
        v.set(x, y, z, c);
      }
      if (lake(x, z)) v.set(x, 1, z, 0x3d8ee0);
    }
    const topAt = (x, z) => (tops.get(Math.round(x) + ',' + Math.round(z)) ?? 0) + 1;
    O.topAt = topAt;
    // pines
    for (const [x, z, h] of [[-20, -10, 12], [-24, 2, 10], [18, 14, 11], [22, -6, 9], [-8, -22, 10], [-26, -16, 9], [24, 6, 8]]) {
      const y0 = topAt(x, z); v.box(x, y0, z, x, y0 + 2, z, 0x6b4529);
      for (let L = 0; L < 4; L++) { const r = 3.4 - L * 0.8; for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) if (dx * dx + dz * dz <= r * r) v.set(x + dx, y0 + 3 + L * 2, z + dz, hash(dx + dz * 3 + L) < 0.5 ? 0x2e7050 : 0x22573f); v.set(x, y0 + 4 + L * 2, z, 0x2e7050); }
    }
    // lookout tower on the peak: four legs, a cabin with windows, a roof and a lightning rod
    const px = 4, pz = -4, py = topAt(px, pz);
    for (const [dx, dz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) v.box(px + dx, py, pz + dz, px + dx, py + 9, pz + dz, 0x7a5a3a);
    for (let y = py + 2; y <= py + 8; y += 3) for (let k = -3; k <= 3; k++) { v.set(px + k, y, pz - 3, 0x8a6a48); v.set(px + k, y, pz + 3, 0x8a6a48); v.set(px - 3, y, pz + k, 0x8a6a48); v.set(px + 3, y, pz + k, 0x8a6a48); }
    v.box(px - 4, py + 10, pz - 4, px + 4, py + 10, pz + 4, 0x9a7650);
    for (const k of [-4, 4]) { v.box(px - 4, py + 11, pz + k, px + 4, py + 11, pz + k, 0x9a7650); v.box(px + k, py + 11, pz - 4, px + k, py + 11, pz + 4, 0x9a7650); }
    v.box(px - 4, py + 19, pz - 4, px + 4, py + 19, pz + 4, 0xb8402f); v.box(px - 3, py + 20, pz - 3, px + 3, py + 20, pz + 3, 0xb8402f); v.box(px - 1, py + 21, pz - 1, px + 1, py + 21, pz + 1, 0xb8402f);
    for (const k of [-4, 4]) for (const j of [-4, 4]) v.box(px + k, py + 11, pz + j, px + k, py + 18, pz + j, 0x7a5a3a);
    v.box(px, py + 22, pz, px, py + 25, pz, 0x9aa3b8);
    O.deck = v3(px, py + 11, pz + 1);
    w.add(voxMesh(v));
    // Roy
    O.roy = voxChar({ size: 0.36, shirt: 0x9a9a52, pants: 0x4d4a36, hair: 0x3a2618, skin: 0xf0c09a, badgeCol: 0xffd23f,
      hat: (h) => { h.box(-6, 8, -6, 5, 8, 5, 0x8a6a3a); h.box(-4, 9, -4, 3, 11, 3, 0x9c7a44); h.box(-4, 9, -4, 3, 9, 3, 0x5a3a20); } });
    w.add(O.roy.root);
    const ev = new Vox(); ev.box(-3, 5, 4, -2, 5, 4, 0x2a1a10); ev.box(1, 5, 4, 2, 5, 4, 0x2a1a10);
    O.brows = voxMesh(ev, { size: 0.36, center: [-0.5, 0, -0.5], noAO: true }); O.roy.head.add(O.brows);
    const rod = new Vox(); rod.line([0, -8, 1], [0, -8, 22], 0x5a3a20); rod.set(0, -8, 22, 0xffffff, 1.2);
    O.rod = voxMesh(rod, { size: 0.36 }); O.roy.armR.add(O.rod); O.rod.visible = false;
    // bolts, rain, fire, smoke, flying bits
    O.bolt = vxParticles(w, 900, 0xdff4ff, 3.2, 0.85);
    O.boltLight = new THREE.PointLight(0xcfe8ff, 0, 120, 1.6); w.add(O.boltLight);
    O.rain = vxParticles(w, 700, 0xa9c8ff, 0.8, 1);
    O.fire = vxParticles(w, 60, 0xffa030, 2.6, 0.5); tintParticles(O.fire, [0xffd040, 0xff8020, 0xff5010, 0xfff0a0]);
    O.smoke = vxParticles(w, 50, 0x50535e, 0, 1.2);
    O.bits = vxParticles(w, 40, 0xffd23f, 2.4, 0.35);
    O.nail = vxParticles(w, 2, 0xffc8d0, 0.6, 0.6);
    O.ebrow = vxParticles(w, 2, 0x2a1a10, 0, 0.6);
  }

  // ------------------------------------------------------------ the backyard
  function buildYard() {
    const w = world('yard', new THREE.Group()); w.position.copy(YD);
    const I = voxIsland({ R: 26, depth: 16, bumps: 0.3, top: [0x6cc24a, 0x5aae3c], seed: 4 });
    const v = I.v, y0 = 1;
    // house
    v.box(-20, y0, -18, -4, y0 + 10, -8, (x, y, z) => (z === -8 && y > y0 + 3 && y < y0 + 8 && (x === -17 || x === -16 || x === -8 || x === -7) ? 0xffe9a8 : 0xe9dfcc), 0);
    v.box(-13, y0, -7, -11, y0 + 6, -7, 0x8a4a2a);
    for (let k = 0; k <= 6; k++) v.box(-21 + k, y0 + 11 + k, -19, -3 - k, y0 + 11 + k, -7, 0xb8402f);
    v.box(-8, y0 + 13, -15, -7, y0 + 18, -14, 0x8a8f99);
    // washing line: two posts and a line
    v.box(-12, y0, 6, -12, y0 + 11, 6, 0x8a6a48); v.box(14, y0, 6, 14, y0 + 11, 6, 0x8a6a48);
    v.line([-12, y0 + 11, 6], [14, y0 + 11, 6], 0xe8e8e8);
    // fence + flowers
    for (let x = -24; x <= 24; x += 2) v.box(x, y0, 20, x, y0 + 3, 20, 0xf3efe6); v.box(-24, y0 + 2, 20, 24, y0 + 2, 20, 0xf3efe6);
    for (let i = 0; i < 14; i++) v.set(Math.round(lerp(-18, 18, H1(i, 1))), y0, Math.round(lerp(10, 18, H1(i, 2))), [0xff5d8f, 0xffd23f, 0xffffff, 0xc77dff][i % 4], 0.6);
    w.add(voxMesh(v));
    // laundry: shirts and sheets flapping on the line
    O.laundry = [];
    const cols = [0xff6b6b, 0x4db8ff, 0xffd23f, 0xffffff, 0x7dff8a, 0xc77dff];
    for (let i = 0; i < 6; i++) {
      const lv = new Vox(), wdt = i % 2 ? 4 : 6;
      lv.box(0, -7, 0, wdt, 0, 0, (x, y) => (y === 0 ? 0xdddddd : cols[i]));
      const m = voxMesh(lv, { center: [wdt / 2, 0, 0], shadow: true }); const g = new THREE.Group(); g.add(m);
      g.position.set(-9 + i * 4, y0 + 10.6, 6); w.add(g); O.laundry.push(g);
    }
    O.wife = voxChar({ size: 0.36, shirt: 0xff7fae, pants: 0xff7fae, hair: 0x8a4a2a, skin: 0xf2c29b,
      hat: (h) => { h.box(-4, 0, -5, 3, 7, -4, 0x8a4a2a); h.box(-5, 1, -4, -5, 7, 2, 0x8a4a2a); h.box(4, 1, -4, 4, 7, 2, 0x8a4a2a); } });
    O.wife.root.position.set(4, y0, 9); O.wife.root.rotation.y = Math.PI; w.add(O.wife.root);
    O.roy2 = voxChar({ size: 0.36, shirt: 0x9a9a52, pants: 0x4d4a36, hair: 0x3a2618, skin: 0xf0c09a, badgeCol: 0xffd23f,
      hat: (h) => { h.box(-6, 8, -6, 5, 8, 5, 0x8a6a3a); h.box(-4, 9, -4, 3, 11, 3, 0x9c7a44); } });
    O.roy2.root.position.set(-6, y0, 12); O.roy2.root.rotation.y = 0.6; w.add(O.roy2.root);
    O.bolt2 = vxParticles(w, 900, 0xdff4ff, 3.2, 0.85);
    O.boltLight2 = new THREE.PointLight(0xcfe8ff, 0, 120, 1.6); w.add(O.boltLight2);
    O.rain2 = vxParticles(w, 400, 0xa9c8ff, 0.8, 1);
    O.smoke2 = vxParticles(w, 40, 0x50535e, 0, 1.2);
    O.hairPoof = (() => { const hv = new Vox(); hv.box(-5, 6, -5, 4, 12, 4, (x, y, z) => (hash(x * 3 + y * 7 + z * 5) < 0.75 - (y - 6) * 0.08 ? 0x2a1a10 : null)); return voxMesh(hv, { size: 0.36, center: [-0.5, 0, -0.5] }); })();
    O.hairPoof.visible = false; O.wife.head.add(O.hairPoof);
  }

  // ------------------------------------------------------------ lightning
  function boltPath(seed, top, bot) {
    const pts = [], N = 16, segs = [];
    for (let i = 0; i <= N; i++) {
      const k = i / N, j = i === 0 || i === N ? 0 : 1;
      pts.push(top.clone().lerp(bot, k).add(v3((H1(i, seed) - 0.5) * 9 * j, (H1(i, seed + 1) - 0.5) * 2 * j, (H1(i, seed + 2) - 0.5) * 6 * j)));
    }
    for (let i = 0; i < N; i++) segs.push([pts[i], pts[i + 1], 1]);
    for (const b of [4, 8, 11]) {   // branches
      let p = pts[b].clone();
      for (let j = 0; j < 4; j++) { const q = p.clone().add(v3((H1(b * 7 + j, seed + 3) - 0.3) * 7 * (b % 2 ? 1 : -1), -4 - H1(j, seed + 4) * 3, (H1(j, seed + 5) - 0.5) * 4)); segs.push([p, q, 0.6]); p = q; }
    }
    return segs;
  }
  // light up the bolt for a strike at ts (local coords of the bolt's world). returns 0-1 brightness
  function drawBolt(ps, light, t, ts, target, seed) {
    const lt = t - ts;
    const on = lt >= -0.02 && lt < 0.32, fl = lt < 0.07 || (lt > 0.11 && lt < 0.17) || lt > 0.21 ? 1 : 0.45;
    if (!on) return 0;
    const segs = boltPath(seed, target.clone().add(v3(8 + (H1(seed, 9) - 0.5) * 12, 95, -14)), target);
    let i = 0;
    for (const [a, b, wd] of segs) {
      const n = Math.ceil(a.distanceTo(b) / 0.6);
      for (let k = 0; k < n && i < ps.userData.n; k++) { const p = a.clone().lerp(b, k / n); ps.userData.put(i++, [p.x, p.y, p.z], [0, 0, 0], wd * fl * (0.9 + H1(i, 3) * 0.6) * (1 - clamp((lt - 0.22) / 0.1) * 0.7)); }
    }
    ps.userData.count(i);
    light.position.copy(target).add(v3(0, 6, 4)); light.intensity = 7 * fl;
    return 1;
  }
  function boltState(t) {   // the most recent strike and how long ago
    let best = null;
    for (const s of STRIKES) if (t >= s.t - 0.03 && (!best || s.t > best.t)) best = s;
    return best;
  }
  const impact = (t, ts) => ({ flash: t > ts - 0.02 && t < ts + 0.04 ? 0.35 : 0, invert: t > ts + 0.04 && t < ts + 0.08 ? 1 : 0, shake: 1.6 * fall(t, ts, ts + 0.7) * (t > ts ? 1 : 0) });

  // ------------------------------------------------------------ Roy's day
  const SPOT = {};
  function placeRoy(t) {
    const R = O.roy; let p, rotY = 0.5, pose = {};
    const fishing = t >= T.s7 - 0.6 && t < T.doctors - 0.1;
    if (t >= T.s1 - 0.6 && t < T.s2 - 0.5) { p = SPOT.deck; rotY = 0.9; }
    else if (fishing) { p = SPOT.lake; rotY = -0.6; }
    else if (t >= T.s4 - 0.4 && t < T.s6 - 0.4) {   // running with his hair on fire
      const k = (t - T.s4) * 0.25; p = SPOT.ridge.clone().add(v3(Math.sin(k * 3) * 5, 0, Math.cos(k * 3) * 3)); rotY = k * 3 + 1.5;
      p.y = O.topAt(p.x, p.z);
      R.walk(t * 16, 1, { open: true, armL: [-2.6, 0, -0.3], armR: [-2.6, 0, 0.3] }); pose = null;
    } else p = SPOT.ridge;
    if (pose) R.walk(t * 6, 0, {});
    // after a strike: arms up, mouth open, rigid jitter
    const s = boltState(t), dt = s ? t - s.t : 9;
    if (s && dt >= 0 && dt < 0.7 && s.who === 'roy') R.pose({ armL: [-2.8, 0, -0.5], armR: [-2.8, 0, 0.5], legL: [0, 0, -0.25], legR: [0, 0, 0.25], open: true, hips: [Math.sin(t * 90) * 0.06, 0, 0] });
    // ankle (strike six): hopping on one leg afterwards
    if (t >= T.s6 + 0.5 && t < T.s7 - 0.6) { R.pose({ legL: [-1.4, 0, 0], armL: [0, 0, -1.2], armR: [0, 0, 1.2], open: true }); p = p.clone(); p.y += Math.abs(Math.sin(t * 9)) * 1.6; }
    if (fishing && !(s && dt < 0.7 && dt >= 0)) R.pose({ armR: [-1.2, 0, 0.1], armL: [-0.6, 0, -0.2] });
    O.rod.visible = fishing;
    R.root.position.copy(p); R.root.rotation.y = rotY;
    O.brows.visible = t < T.s2 + 0.05;
  }
  function royHead() { return O.roy.head.localToWorld(v3(0, 1.4, 0)); }
  function animMount(t, rainK = 1) {
    placeRoy(t);
    fallField(O.rain, t, [-40, 40, -30, 34, 70, -4], rainK, { speed: 70, wind: 0.12, size: 0.16, stretch: 2.2, wobble: 0 });
    const s = boltState(t);
    let b = 0;
    if (s && s.world === 'mount') b = drawBolt(O.bolt, O.boltLight, t, s.t, s.target(), s.seed);
    if (!b) { O.bolt.userData.count(0); O.boltLight.intensity = 0; }
    // smoke after Roy's strikes
    const dt = s ? t - s.t : 9;
    if (s && s.who === 'roy' && dt > 0 && dt < 2.2) { const h = royHead(); riseField(O.smoke, t, [h.x - 1.5, h.x + 1.5, h.z - 1.5, h.z + 1.5, h.y - 3, h.y + 9], fall(t, s.t + 1.4, s.t + 2.2), { speed: 5, size: 0.7, wobble: 1 }); }
    else O.smoke.userData.count(0);
    // hair on fire (strikes four and five)
    const fk = rise(t, T.s4, T.s4 + 0.1) * fall(t, T.s6 - 0.5, T.s6 - 0.2);
    if (fk > 0) { const h = royHead(); riseField(O.fire, t, [h.x - 1.6, h.x + 1.6, h.z - 1.6, h.z + 1.6, h.y - 0.5, h.y + 4.5], fk, { speed: 9, size: 0.9, wobble: 0.6 }); }
    else O.fire.userData.count(0);
    // the toenail and the eyebrows flying off; sparks at shoulder and ankle
    const flyOff = (ps, t0, from) => {
      const lt = t - t0; if (lt < 0 || lt > 1.4) { ps.userData.count(0); return; }
      for (let i = 0; i < 2; i++) ps.userData.put(i, [from.x + lt * 9 * (i ? 1 : -1), from.y + lt * 14 - 16 * lt * lt, from.z + lt * 6], [lt * 9, lt * 7, 0], i ? 1 : 0.9);
      ps.userData.count(ps === O.nail ? 1 : 2);
    };
    flyOff(O.nail, T.s1 + 0.05, O.roy.root.position.clone().add(v3(0.6, 0.3, 0.8)));
    flyOff(O.ebrow, T.s2 + 0.05, royHead().add(v3(0, 0.3, 1.2)));
    const sh = O.roy.armR.localToWorld(v3(0, 0, 0)), an = O.roy.legL.localToWorld(v3(0, -2.6, 0));
    if (t > T.s3 && t < T.s3 + 1) burst(O.bits, t, T.s3 + 0.03, sh, { speed: 14, grav: 10, life: 0.9, scale: 1 });
    else if (t > T.s6 && t < T.s6 + 1) burst(O.bits, t, T.s6 + 0.03, an, { speed: 14, grav: 10, life: 0.9, scale: 1 });
    else O.bits.userData.count(0);
  }

  // ------------------------------------------------------------ build
  VXKIT.build = () => {
    const q = (s) => cue(s);
    Object.assign(T, {
      struck: q('struck'), seven: q('seven'), lived: q('lived'), roy: q('Roy Sullivan'), ranger: q('park ranger'), virginia: q('Virginia'),
      looks: q('Lightning looks'), easiest: q('easiest'), ground: q('ground'), upThere: q('up there'), usually: q('usually Roy'),
      s1: q('Strike one'), toenail: q('toenail'), s2: q('Two'), eyebrows: q('eyebrows'), s3: q('Three'), shoulder: q('shoulder'), s4: q('Four'), s5: q('five'), fire: q('fire'),
      s6: q('Six'), ankle: q('ankle'), s7: q('Seven, while'), fishing: q('fishing'), doctors: q('Doctors'), every: q('every single'),
      even: q('even struck'), wife: q('his wife'), laundry: q('laundry'), struck2: q('Struck by#2'), times: q('seven times#2'),
    });
    buildMountain(); buildYard();
    const top = O.topAt;
    SPOT.ridge = v3(-6, top(-6, 8), 8); SPOT.deck = O.deck.clone(); SPOT.lake = v3(-9, top(-9, 8), 8);
    const royAt = () => O.roy.root.position.clone().add(v3(0, 6, 0));
    const add = (t, who = 'roy', world = 'mount', target = royAt) => STRIKES.push({ t, who, world, target, seed: STRIKES.length * 7 + 3 });
    add(T.struck + 0.05);
    add(T.usually + 0.05);
    for (const k of ['s1', 's2', 's3', 's4', 's5', 's6']) add(T[k] + 0.05);
    add(T.fishing + 0.05);
    add(T.wife + 0.05, 'wife', 'yard', () => v3(4, 7, 9));
    add(T.struck2 + 0.05);
  };

  // ------------------------------------------------------------ HUD: STRIKES counter with seven bolt icons
  function boltIcon(ctx, x, y, s, on, glow) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.beginPath(); ctx.moveTo(4, -22); ctx.lineTo(-12, 3); ctx.lineTo(-1, 3); ctx.lineTo(-6, 22); ctx.lineTo(12, -4); ctx.lineTo(1, -4); ctx.lineTo(8, -22); ctx.closePath();
    ctx.lineWidth = 7; ctx.strokeStyle = UI.ink; ctx.stroke(); ctx.fillStyle = on ? (glow ? '#ffffff' : '#ffd23f') : 'rgba(255,255,255,0.18)'; ctx.fill();
    ctx.restore();
  }
  const strikeCount = (t) => { let n = 0; for (const k of ['s1', 's2', 's3', 's4', 's5', 's6', 's7']) if (t >= T[k] + 0.05) n++; if (t >= T.doctors) n = 7; return n; };
  VXKIT.hud = (ctx, st, t) => {
    const h = st.hud; if (!h || h.show <= 0.01) return;
    ctx.save(); ctx.globalAlpha = h.show;
    const n = h.n, x0 = W / 2 - 3 * 92, y = 230;
    ctx.fillStyle = 'rgba(20,16,50,0.75)'; ctx.beginPath(); ctx.roundRect(x0 - 70, y - 70, 92 * 6 + 140, 140, 36); ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = UI.ink; ctx.stroke();
    ctx.font = "400 28px 'Archivo Black'"; ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.textAlign = 'center'; ctx.fillText('STRIKES', W / 2, y - 92 + 0);
    for (let i = 0; i < 7; i++) {
      const on = i < n, lastAt = [T.s1, T.s2, T.s3, T.s4, T.s5, T.s6, T.s7][i] + 0.05, b = on ? 1 + 0.6 * (1 - prog(t, lastAt, lastAt + 0.25)) : 0.8;
      boltIcon(ctx, x0 + i * 92, y, 1.5 * b, on, on && t - lastAt < 0.15);
    }
    ctx.restore();
  };
  const hudAt = (t) => ({ show: rise(t, T.s1 - 0.4, T.s1) * fall(t, T.even - 0.3, T.even), n: strikeCount(t) });

  // ------------------------------------------------------------ scenes
  const SKY = { storm: ['#141a33', '#46507a'], flash: ['#c9d8ff', '#ffffff'], calm: ['#5d8fdc', '#d8e8ff'], dusk: ['#2a2350', '#8a5a7a'] };
  const mountBase = (t, flashK = 0) => ({ world: 'mount', bg: lerpSky(SKY.storm, SKY.flash, flashK * 0.6), hemi: [0xaab8e0, 0x30304a, 0.75], sun: { dir: v3(0.4, 1, 0.5), color: 0xc8d4ff, i: 0.9 }, shadowAt: v3(0, 8, 0), shadowR: 45, exposure: 0.95, bloom: 0.8, bloomThr: 0.9 });
  const flashOf = (t) => { const s = boltState(t); return s ? clamp(1 - (t - s.t) / 0.35) * (t >= s.t - 0.02 ? 1 : 0) : 0; };
  const hookCam = (t) => camAt(MT, [30 + t * 0.5, 26, 74], [-4, 9, 4]);
  const near = (p, d = [10, 4, 24], l = [0, 3, 0], fov = 38) => ({ pos: p.clone().add(v3(...d)), look: p.clone().add(v3(...l)), fov });
  const raysAt = (t) => { const s = boltState(t); return s && t - s.t < 0.3 && t >= s.t - 0.02 ? { at: s.target().clone().add(s.world === 'yard' ? YD : v3(0, 0, 0)), k: 0.3, col: 0xcfe0ff } : null; };

  VXKIT.scenes.hook = {
    frame(sc, t) {
      animMount(t);
      const cam = camLerp(hookCam(t), near(SPOT.ridge, [12, 8, 34], [0, 8, 0]), rise(t, T.struck - 0.4, T.struck + 0.05));
      const s = STRIKES[0], im = impact(t, s.t);
      return { ...mountBase(t, flashOf(t)), cam: camLerp(cam, near(SPOT.ridge, [14, 6, 32], [0, 3.5, 0]), rise(t, T.lived - 0.3, sc.T.end)), focus: SPOT.ridge.clone().add(v3(0, 3, 0)), aperture: 14, ...im, rays: raysAt(t), hud: { show: 0 } };
    },
    ui(ctx, sc, t) {
      slam(ctx, '7 TIMES', t, T.seven - 0.05, { y: 520, size: 170, until: T.lived - 0.05 });
      badge(ctx, 'AND LIVED!', t, T.lived, { y: 540, bg: '#4dff8a', edge: '#1f9a4a', until: sc.T.end + 0.1, size: 120 });
    },
    sfx(sc, S) { S('rain', 0, { gain: -16 }); S('zap', T.struck); S('thunder', T.struck + 0.08, { gain: -6 }); S('stamp', T.seven, { gain: -12 }); S('ding', T.lived, { gain: -10 }); },
    review: (sc) => [0.5, T.struck + 0.13, T.seven + 0.2, T.lived + 0.3],
  };

  VXKIT.scenes.ranger = {
    frame(sc, t) {
      animMount(t, 0.15);
      O.roy.walk(t * 7, 0.7);
      const k = rise(t, sc.T.at, sc.T.end);
      const cam = camLerp(near(SPOT.ridge, [9, 4, 18], [0, 3.5, 0]), camAt(MT, [-30, 34, 80], [0, 8, 0]), rise(t, T.virginia - 0.3, sc.T.end + 0.3));
      return { world: 'mount', bg: SKY.calm, hemi: [0xdfe8ff, 0x50597a, 0.95], sun: { dir: v3(0.5, 1, 0.6), color: 0xfff0dc, i: 2.0 }, shadowAt: v3(0, 8, 0), shadowR: 45, exposure: 0.85, bloom: 0.5, cam: drift(cam, t, 0.6), focus: k < 0.6 ? SPOT.ridge.clone().add(v3(0, 3, 0)) : cam.look, aperture: 14, hud: { show: 0 } };
    },
    ui(ctx, sc, t) {
      pin3d(ctx, royHead(), 'ROY SULLIVAN', t, T.roy, { until: T.virginia, side: 1, dx: 80, dy: -160, color: '#ffd23f' });
      badge(ctx, 'PARK RANGER', t, T.ranger, { y: 1560, bg: '#5aa04a', edge: '#2f6a2a', until: T.virginia, size: 84 });
      badge(ctx, 'VIRGINIA, USA', t, T.virginia, { y: 520, bg: '#4db8ff', edge: '#1f6fb5', until: sc.T.end + 0.1, size: 88 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('birds', sc.T.at, { gain: -14 }); S('pin', T.roy); S('pin', T.ranger + 0.1); S('whoosh', T.virginia - 0.2); },
    review: (sc) => [T.roy + 0.3, T.virginia + 0.4],
  };

  VXKIT.scenes.path = {
    frame(sc, t) {
      animMount(t);
      const cam = camPath(t, [[0, camAt(MT, [36, 40, 90], [0, 12, 0])], [T.upThere - 0.2, near(SPOT.ridge, [16, 10, 34], [0, 4, 0])]]);
      const im = impact(t, STRIKES[1].t);
      return { ...mountBase(t, flashOf(t)), cam, focus: cam.look, aperture: 12, ...im, rays: raysAt(t), hud: { show: 0 } };
    },
    ui(ctx, sc, t) {
      pin3d(ctx, at(MT, 4, O.deck.y + 9, -4), 'TALLEST POINT?', t, T.easiest, { until: T.upThere, side: -1, dx: 60, dy: -120, color: '#ffd23f' });
      badge(ctx, 'EASIEST PATH', t, T.easiest, { y: 1560, bg: '#ffd23f', edge: '#c8901a', until: T.upThere - 0.1, size: 88 });
      badge(ctx, 'ROY!', t, T.usually + 0.1, { y: 520, bg: '#ff4d6d', edge: '#a3173a', until: sc.T.end + 0.1, size: 140 });
    },
    sfx(sc, S) { S('whooshDown', sc.T.at - 0.1); S('rumble', T.looks, { gain: -10 }); S('riser', T.upThere - 0.4, { gain: -14, dur: 1.0 }); S('zap', T.usually); S('thunder', T.usually + 0.08, { gain: -6 }); },
    review: (sc) => [T.easiest + 0.3, T.usually + 0.13, T.usually + 0.5],
  };

  VXKIT.scenes.strikes = {
    frame(sc, t) {
      animMount(t);
      const keys = [
        [0, near(SPOT.deck, [11, 4, 19], [0, 3, 0])],
        [T.s2 - 0.35, near(SPOT.ridge, [3, 4, 14], [0, 5, 0]), 0.3],
        [T.s3 - 0.35, near(SPOT.ridge, [-12, 5, 16], [0, 4, 0]), 0.3],
        [T.s4 - 0.35, near(SPOT.ridge, [20, 10, 30], [0, 2, 0]), 0.3],
        [T.s6 - 0.35, near(SPOT.ridge, [8, 2, 20], [0, 2, 0]), 0.3],
        [T.s7 - 0.4, near(SPOT.lake, [10, 6, 26], [-3, 2, 0]), 0.35],
      ];
      const cam = camPath(t, keys);
      let im = {}; for (const k of ['s1', 's2', 's3', 's4', 's5', 's6', 's7']) { const s = STRIKES.find((x) => Math.abs(x.t - (k === 's7' ? T.fishing + 0.05 : T[k] + 0.05)) < 1e-6); if (s && t > s.t - 0.03 && t < s.t + 0.8) im = impact(t, s.t); }
      return { ...mountBase(t, flashOf(t)), cam, focus: O.roy.root.position.clone().add(v3(0, 3, 0)), aperture: 16, ...im, rays: raysAt(t), hud: hudAt(t) };
    },
    ui(ctx, sc, t) {
      const y = 1560, o = (s, a, b, extra = {}) => badge(ctx, s, t, a, { y, until: b, size: 80, ...extra });
      o('TOENAIL GONE', T.toenail, T.s2 - 0.05, { bg: '#ff8aa8', edge: '#b0476a' });
      o('NO EYEBROWS', T.eyebrows, T.s3 - 0.05, { bg: '#8a7dff', edge: '#4b3fb5' });
      o('SCORCHED', T.shoulder, T.s4 - 0.05, { bg: '#ff7a2f', edge: '#a8420d' });
      o('HAIR ON FIRE!', T.fire - 0.1, T.s6 - 0.05, { bg: '#ff4d6d', edge: '#a3173a', size: 92 });
      o('OUCH! ANKLE', T.ankle, T.s7 - 0.05, { bg: '#ffb020', edge: '#b86e00' });
      o('GONE FISHING', T.fishing + 0.2, sc.T.end + 0.1, { bg: '#4db8ff', edge: '#1f6fb5' });
      speedLines(ctx, t, (() => { const s = boltState(t); return s ? fall(t, s.t, s.t + 0.4) * (t >= s.t ? 1 : 0) : 0; })(), { alpha: 0.6 });
    },
    sfx(sc, S) {
      for (const k of ['s1', 's2', 's3', 's4', 's5', 's6']) { S('zap', T[k] + 0.03); S('thunder', T[k] + 0.1, { gain: -9 }); S('pin', T[k] + 0.1, { gain: -12 }); }
      S('zap', T.fishing + 0.03); S('thunder', T.fishing + 0.1, { gain: -7 }); S('splash', T.fishing + 0.2, { gain: -10 });
      S('fire', T.fire - 0.2, { gain: -10 }); S('ouch', T.ankle, { gain: -12 });
    },
    review: (sc) => [T.s1 + 0.13, T.toenail + 0.3, T.eyebrows + 0.3, T.fire + 0.2, T.ankle + 0.3, T.fishing + 0.13, T.fishing + 0.6],
  };

  VXKIT.scenes.doctors = {
    frame(sc, t) {
      animMount(t, 0.4);
      O.roy.pose({ armR: [-2.9, 0, 0.3], open: true }); O.roy.root.position.copy(SPOT.ridge); O.roy.root.rotation.y = 0.3;
      const cam = camLerp(near(SPOT.ridge, [6, 4, 16], [0, 4, 0]), near(SPOT.ridge, [10, 6, 24], [0, 4, 0]), rise(t, sc.T.at, sc.T.end));
      return { ...mountBase(t, 0), bg: SKY.dusk, cam, focus: SPOT.ridge.clone().add(v3(0, 4, 0)), aperture: 14, hud: hudAt(t) };
    },
    ui(ctx, sc, t) {
      // a medical chart: seven ticks
      const k = pop(t, sc.T.at + 0.05, 0.3); if (k <= 0) return;
      ctx.save(); ctx.translate(W / 2, 1520); ctx.scale(k, k); ctx.rotate(-0.03);
      ctx.fillStyle = UI.ink; ctx.beginPath(); ctx.roundRect(-330, -110, 660, 230, 30); ctx.fill();
      ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.roundRect(-320, -120, 640, 220, 26); ctx.fill();
      ctx.font = "400 40px 'Archivo Black'"; ctx.fillStyle = UI.ink; ctx.textAlign = 'center'; ctx.fillText('MEDICAL RECORD', 0, -70);
      for (let i = 0; i < 7; i++) { const x = -255 + i * 85, on = t > T.every + i * 0.11; ctx.strokeStyle = '#9aa0b8'; ctx.lineWidth = 5; ctx.strokeRect(x - 28, -20, 56, 56); if (on) gameText(ctx, '✓', x, 8, 60, '#2fd16a', { depth: 3, shine: false }); }
      ctx.restore();
      badge(ctx, 'CONFIRMED', t, T.every + 0.8, { y: 520, bg: '#4dff8a', edge: '#1f9a4a', until: sc.T.end + 0.1, size: 110 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); for (let i = 0; i < 7; i++) S('tick', T.every + i * 0.11, { gain: -12 }); S('stamp', T.every + 0.8, { gain: -10 }); },
    review: (sc) => [T.every + 0.9],
  };

  VXKIT.scenes.wife = {
    frame(sc, t) {
      const ts = STRIKES[STRIKES.length - 2].t, lt = t - ts;
      for (let i = 0; i < O.laundry.length; i++) O.laundry[i].rotation.x = Math.sin(t * 3 + i) * 0.35 + 0.15;
      const W2 = O.wife, R2 = O.roy2;
      if (lt < 0) { W2.pose({ armL: [-2.8, 0, -0.2], armR: [-2.6, 0, 0.3] }); O.hairPoof.visible = false; }
      else if (lt < 0.7) { W2.pose({ armL: [-2.8, 0, -0.6], armR: [-2.8, 0, 0.6], open: true, hips: [Math.sin(t * 90) * 0.06, 0, 0] }); O.hairPoof.visible = true; }
      else { W2.pose({ armL: [0, 0, -0.5], armR: [0, 0, 0.5], open: true }); O.hairPoof.visible = true; }
      R2.pose(lt > 0 ? { armL: [-2.6, 0, -0.4], armR: [-2.6, 0, 0.4], open: true } : { armR: [-0.4, 0, 0.2] });
      let b = 0; if (lt > -0.05 && lt < 0.35) b = drawBolt(O.bolt2, O.boltLight2, t, ts, v3(4, 7, 9), 41);
      if (!b) { O.bolt2.userData.count(0); O.boltLight2.intensity = 0; }
      fallField(O.rain2, t, [-28, 28, -20, 24, 60, -2], rise(t, sc.T.at, T.wife), { speed: 70, size: 0.16, stretch: 2.2, wobble: 0 });
      if (lt > 0 && lt < 2.5) riseField(O.smoke2, t, [2.5, 5.5, 7.5, 10.5, 6, 16], 1, { speed: 5, size: 1.1 }); else O.smoke2.userData.count(0);
      const cam = camLerp(camAt(YD, [26, 18, 62], [0, 6, 4]), camAt(YD, [14, 8, 34], [2, 5, 8]), rise(t, sc.T.at, T.laundry));
      const im = impact(t, ts), fk = clamp(1 - lt / 0.35) * (lt >= -0.02 ? 1 : 0);
      return { world: 'yard', bg: lerpSky(lerpSky(SKY.calm, SKY.storm, rise(t, sc.T.at, T.wife)), SKY.flash, fk), hemi: [0xdfe8ff, 0x50597a, 0.85], sun: { dir: v3(0.5, 1, 0.7), color: 0xfff0dc, i: lerp(1.9, 0.9, rise(t, sc.T.at, T.wife)) }, shadowAt: YD, shadowR: 40, exposure: 0.88, bloom: 0.75, cam, focus: at(YD, 2, 5, 8), aperture: 14, ...im, rays: lt > -0.02 && lt < 0.3 ? { at: at(YD, 4, 7, 9), k: 0.3, col: 0xcfe0ff } : null, hud: { show: 0 } };
    },
    ui(ctx, sc, t) {
      badge(ctx, 'HIS WIFE TOO?!', t, T.wife, { y: 520, bg: '#ff5d8f', edge: '#a3173a', until: sc.T.end + 0.1, size: 100 });
      pin3d(ctx, at(YD, 0, 10, 6), 'LAUNDRY DAY', t, T.laundry - 0.1, { side: -1, dx: 60, dy: -160, until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('rumble', sc.T.at + 0.3, { gain: -12 }); S('zap', T.wife + 0.03); S('thunder', T.wife + 0.1, { gain: -6 }); S('pin', T.laundry); },
    review: (sc) => [sc.T.at + 0.5, T.wife + 0.13, T.laundry + 0.3],
  };

  VXKIT.scenes.end = {
    frame(sc, t) {
      animMount(t);
      const k = rise(t, T.times - 0.2, DURATION - 0.05);
      const cam = camLerp(near(SPOT.ridge, [12, 5, 26]), hookCam(0), ease.inOutSine(k));
      const s = STRIKES[STRIKES.length - 1], im = impact(t, s.t);
      return { ...mountBase(t, flashOf(t)), cam, focus: SPOT.ridge.clone().add(v3(0, 3, 0)), aperture: 14, ...im, rays: raysAt(t), hud: { show: 0 } };
    },
    ui(ctx, sc, t) { slam(ctx, '7 TIMES', t, T.times - 0.05, { y: 520, size: 170, until: DURATION + 1 }); },
    sfx(sc, S) { S('zap', T.struck2 + 0.03); S('thunder', T.struck2 + 0.1, { gain: -6 }); S('stamp', T.times, { gain: -10 }); },
    review: (sc) => [T.struck2 + 0.12, DURATION - 0.05],
  };
})();
