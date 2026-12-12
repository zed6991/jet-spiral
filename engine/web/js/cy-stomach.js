// Clay kit: "Your Stomach Growl Isn't Hunger" (shorts/stomach-growl).
// Worlds: belly (stomach character, hard-hat cleaning crew, trash bin), gut (winding intestine, squeeze wave, crumbs and
// bacteria, clock, name sign), tube (see-through gut section: food muffles, gas and liquid rumble).
'use strict';

const SG = {};
const T = (s) => cue(s);
const PINK = 0xff8fab;

function worker() {
  const b = blob({ body: 0x4dabf7, limb: 0x339af0, hand: 0xffd2b8, hat: 'hardhat', hatCol: 0xffc531, legCol: 0x1c7ed6, feet: 0x343a40, scale: 0.5 });
  const broom = new THREE.Group(); broom.position.set(0, -0.48, 0); b.armR.add(broom);
  const h = capsule(0.035, 1.1, clayMat(0xb07b5a), broom); h.position.y = -0.3;
  const br = mesh(new THREE.ConeGeometry(0.2, 0.32, 24), clayMat(0xffd43b)); br.position.y = -0.95; broom.add(br);
  b.broom = broom; return b;
}
function soundRings(parent, n, color = 0xffffff) { return Array.from({ length: n }, () => { const m = mesh(new THREE.TorusGeometry(1, 0.04, 10, 64), new THREE.MeshBasicMaterial({ color, transparent: true }), false); m.visible = false; parent.add(m); return m; }); }
function ringsAt(rings, t, t0, pos, o = {}) {
  rings.forEach((m, i) => { const q = clamp((t - t0 - i * (o.gap ?? 0.12)) / (o.life ?? 0.6)); m.visible = t > t0 + i * (o.gap ?? 0.12) && q < 1; if (!m.visible) return;
    m.position.set(...pos); m.rotation.y = o.ry ?? 0; m.scale.setScalar((o.r0 ?? 0.4) + q * (o.r1 ?? 1.6)); m.material.opacity = 0.9 * (1 - q); });
}
function clock() {
  const g = new THREE.Group();
  const face = mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.2, 64), clayMat(0xffffff)); face.rotation.x = Math.PI / 2; g.add(face);
  const rim = mesh(new THREE.TorusGeometry(0.92, 0.1, 16, 64), clayMat(0xff6b6b)); g.add(rim);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, d = ball(0.05, clayMat(0x26306b), Math.sin(a) * 0.72, Math.cos(a) * 0.72, 0.12, g); d.castShadow = false; }
  const hh = new THREE.Group(), mh = new THREE.Group(); hh.position.z = 0.14; mh.position.z = 0.16; g.add(hh, mh);
  const a1 = capsule(0.05, 0.35, clayMat(0x26306b), hh); a1.position.y = 0.2; const a2 = capsule(0.04, 0.55, clayMat(0x26306b), mh); a2.position.y = 0.3;
  for (const s of [-1, 1]) { const bell = ball(0.22, clayMat(0xff6b6b), s * 0.6, 0.85, -0.05, g); bell.scale.set(0.22, 0.16, 0.22); }
  g.hh = hh; g.mh = mh; return g;
}

CYKIT.wipe = '#c2255c';
CYKIT.hook = { lines: ['THAT GROWL', "ISN'T HUNGER"], until: 'About two-0.3', cols: ['#ffffff', SUN] };

CYKIT.build = (CY) => {
  // ---- belly
  const B = CY.world('belly');
  B.add(island(6, { top: 0xfff4e6, side: 0xf4c6a0 }));
  SG.st = blob({ body: PINK, limb: 0xf06595, hand: 0xffd2b8, legCol: 0xd6336c, feet: 0xffffff, scale: 1.6, sheen: 0xffd6e2 }); B.add(SG.st.root);
  const pipe = capsule(0.16, 0.5, clayMat(0xf783ac), SG.st.body); pipe.position.set(-0.25, 1.65, -0.05); pipe.rotation.z = 0.4;
  SG.rings = soundRings(B, 4);
  SG.crew = [0, 1, 2].map(() => { const w = worker(); B.add(w.root); return w; });
  const bin = new THREE.Group(); bin.position.set(2.6, 0.2, 0.9); B.add(bin); SG.bin = bin;
  const can = mesh(new THREE.CylinderGeometry(0.55, 0.45, 1.2, 48), clayMat(0x51cf66)); can.position.y = 0.6; bin.add(can);
  SG.lid = new THREE.Group(); SG.lid.position.set(-0.55, 1.22, 0); bin.add(SG.lid);
  const lid = mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.12, 48), clayMat(0x40c057)); lid.position.x = 0.55; SG.lid.add(lid);
  SG.bag = ball(0.32, clayMat(0x343a40, { rough: 0.3, clearcoat: 0.6 }), 0, 0, 0, B); SG.bag.scale.set(0.32, 0.38, 0.32);
  const tie = ball(0.08, clayMat(0x343a40), 0, 0.4, 0, SG.bag); tie.scale.set(0.4, 0.5, 0.4);
  for (const [x, z, s] of [[-4.3, -2.4, 0.9], [4.3, -2.6, 0.75]]) B.add(roundTree(x, z, s, 0x8fd3a8));
  // ---- gut
  const G = CY.world('gut');
  G.add(island(6.6, { top: 0xfff4e6, side: 0xf4c6a0 }));
  const pts = [v3(-3.4, 2.2, -1.0), v3(-1.8, 1.6, -1.6), v3(0, 1.2, -1.0), v3(1.8, 1.0, -1.6), v3(3.2, 0.9, -0.4), v3(1.8, 0.8, 0.6), v3(0, 0.8, 0.2), v3(-1.8, 0.8, 0.9), v3(-2.6, 0.75, 2.2), v3(-0.6, 0.7, 2.6), v3(1.6, 0.7, 2.4), v3(3.4, 0.7, 2.0)];
  SG.curve = new THREE.CatmullRomCurve3(pts);
  const tube = mesh(new THREE.TubeGeometry(SG.curve, 320, 0.38, 24), clayMat(0xff8fab, { sheenColor: 0xffd6e2 })); G.add(tube);
  const sto = ball(1, clayMat(PINK, { sheenColor: 0xffd6e2 }), -3.6, 2.6, -0.8, G); sto.scale.set(1.0, 0.8, 0.7); sto.rotation.z = -0.6;
  SG.bulge = mesh(new THREE.TorusGeometry(0.42, 0.16, 16, 48), clayMat(0xf06595, { emissive: 0xf06595, glow: 0.2 })); G.add(SG.bulge);
  SG.crumbs = Array.from({ length: 12 }, (_, i) => { const bact = i % 3 === 0;
    const m = ball(bact ? 0.16 : 0.12, clayMat(bact ? 0x69db7c : 0xb07b5a), 0, 0, 0, G); if (bact) { const e = ball(0.05, clayMat(0xffffff), 0, 0.05, 0.13, m); e.scale.setScalar(0.3); } return m; });
  SG.clock = clock(); SG.clock.position.set(2.7, 3.4, -1.4); G.add(SG.clock);
  const sign = new THREE.Group(); sign.position.set(0, 0.2, 1.4); G.add(sign); SG.sign = sign;
  for (const s of [-1, 1]) { const p = capsule(0.1, 2.2, clayMat(0xb07b5a), sign); p.position.set(s * 2.0, 1.2, -0.05); }
  const sb = roundBox(4.6, 1.9, 0.25, 0.15, clayMat(0xffd43b)); sb.position.y = 2.8; sign.add(sb);
  SG.signFace = canvasPanel(4.3, 1.65, 1024, null); SG.signFace.position.set(0, 2.8, 0.13); sign.add(SG.signFace);
  SG.gcrew = [0, 1].map(() => { const w = worker(); G.add(w.root); return w; });
  // ---- tube close-up
  const U = CY.world('tube');
  U.add(island(6, { top: 0xf3f0ff, side: 0xc5b3ff }));
  const wall = mesh(new THREE.CylinderGeometry(1.1, 1.1, 8, 64, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xf06595, roughness: 0.3, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false, clearcoat: 1 }), false);
  wall.rotation.z = Math.PI / 2; wall.position.y = 1.6; U.add(wall);
  SG.squeeze = mesh(new THREE.TorusGeometry(1.1, 0.28, 20, 64), clayMat(0xf06595, { sheenColor: 0xffd6e2 })); SG.squeeze.rotation.y = Math.PI / 2; SG.squeeze.position.y = 1.6; U.add(SG.squeeze);
  const fc = [0xff922b, 0x94d82d, 0xfcc419, 0xe8590c, 0xb07b5a];
  SG.food = Array.from({ length: 16 }, (_, i) => { const m = i % 2 ? roundBox(0.45, 0.4, 0.45, 0.12, clayMat(fc[i % 5])) : ball(0.26, clayMat(fc[i % 5]), 0, 0, 0); U.add(m); return m; });
  SG.gas = Array.from({ length: 12 }, () => { const m = ball(0.3, glossMat(0xe7f5ff, { opacity: 0.55 }), 0, 0, 0, U); m.castShadow = false; return m; });
  SG.liquid = ball(1, glossMat(0x4dabf7, { opacity: 0.8 }), 0, 0, 0, U); SG.liquid.scale.set(1.4, 0.3, 0.8);
  SG.trings = soundRings(U, 5, 0xffffff);
};

// ---------------------------------------------------------------- helpers

const cam = (look, ang, dist, h, fov = 40) => ({ pos: orbit(look, ang, dist, h), look, fov });
function waveAt(t, t0, t1) { return clamp((t - t0) / (t1 - t0)); }
function placeOnCurve(o, u, lift = 0) { const p = SG.curve.getPointAt(clamp(u)); o.position.set(p.x, p.y + lift, p.z); return p; }
function drawSign(t) {
  SG.signFace.userData.ct.redraw((g, w, h) => {
    g.fillStyle = '#fff3bf'; g.fillRect(0, 0, w, h);
    [['MIGRATING', T('migrating')], ['MOTOR', T('motor')], ['COMPLEX', T('complex')]].forEach(([s, t0], i) => {
      const k = popIn(t, t0 - 0.05, 3, 0.5); if (k <= 0) return;
      g.save(); g.translate(w / 2, 85 + i * 120); g.scale(k, k); textCanvas(g, s, 0, 0, 104, ['#c2255c', '#26306b', '#1c7ed6'][i]); g.restore();
    });
  });
}

// ---------------------------------------------------------------- scenes

CYKIT.scenes.hook = {
  sfx(sc, S) { S('growlS', 0.05); S('stamp', 0.1); S('buzz', T('food') - 0.05); S('broom', T('cleaning') - 0.1); S('pin', T('crew')); },
  frame(sc, t) {
    const g1 = 0.05, g2 = T('growl') - 0.05;
    const shake = (t > g1 && t < g1 + 1.4 ? Math.sin(t * 40) * 0.08 * (1 - (t - g1) / 1.4) : 0);
    SG.st.root.position.set(-0.6, 0.27, 0); SG.st.root.rotation.y = 0.15;
    poseBlob(SG.st, t, { squash: shake * 1.5, tilt: shake, mood: t < 1.6 ? 'o' : t < T('cleaning') ? 'sad' : 'smile', armsUp: t > T('cleaning') ? 0.4 : 0, look: [0.3, 0], seed: 1 });
    ringsAt(SG.rings, t, g1 + 0.1, [-0.6, 2.0, 0.85], { r1: 2.4, gap: 0.18, life: 0.8 });
    const tc = T('cleaning') - 0.15;
    SG.crew.forEach((w, i) => {
      const k = clamp(popIn(t, tc + i * 0.12, 2.2, 0.55)); w.root.visible = t > tc + i * 0.12;
      w.root.position.set(mix(3.5, 1.2 + i * 0.75, ease.out(clamp((t - tc - i * 0.12) / 0.7))), 0.27, 1.4 - i * 0.5); w.root.rotation.y = -0.5; w.root.scale.setScalar(0.5 * Math.max(0.001, k));
      poseBlob(w, t, { walk: t < tc + 0.8 ? 1 : 0.2, speed: 10, mood: 'smile', look: [-0.4, 0], seed: 3 + i }); w.broom.rotation.z = Math.sin(t * 10 + i) * 0.4;
    });
    SG.bag.visible = false; SG.lid.rotation.z = 0;
    const look = [0.2, 2.0, 0.3], k = ease.inOut(clamp(t / 4.6));
    return { world: 'belly', cam: cam(look, mix(0.3, 0.1, k), mix(12, 14.5, k), mix(3.0, 3.6, k)), bg: ['#ffa8c5', '#fff0f6'], shake: Math.abs(shake) * 0.6 };
  },
  ui(ctx, sc, t) {
    const [x, y] = pin([0.6, 3.2, 0]);
    bubble(ctx, t, x + 120, y + 20, T('asking') - 0.1, T('cleaning') - 0.1, (c, r) => {
      c.font = "400 110px 'Archivo Black'"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🍔', 0, 6);
      if (t > T('food') - 0.05) { const k = prog(t, T('food') - 0.05, T('food') + 0.15); c.strokeStyle = '#f03e3e'; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); c.moveTo(-60, -60); c.lineTo(-60 + 120 * k, -60 + 120 * k); c.moveTo(60, -60); c.lineTo(60 - 120 * k, -60 + 120 * k); c.stroke(); }
    });
    stamp(ctx, t, 'CLEANING CREW', 540, 1230, T('crew') - 0.1, sc.T.end, { size: 72, col: '#1c7ed6' });
  },
  review: () => [0.4, 1.6, 2.6, 4.2],
};

const SWEEP = {};
CYKIT.scenes.sweep = {
  sfx(sc, S) { S('tick', T('two') - 0.1); S('pin', T('meal')); S('tick', T('your gut')); S('tick', T('starts')); S('pin', T('stomach#2')); S('tick', T('squeezing')); S('tick', T('hours')); S('pin', T('sweep') - 0.05); S('squelch', T('wave') - 0.05); S('broom', T('rolls')); S('gurgle', T('intestines')); S('pin', T('crumbs')); S('squelch', T('bacteria')); },
  frame(sc, t, lt) {
    const w0 = T('wave') - 0.2, w1 = T('crumbs') + 0.6, u = waveAt(t, w0, w1);
    SG.bulge.visible = t > w0; const p = placeOnCurve(SG.bulge, u * 0.98), tg = SG.curve.getTangentAt(clamp(u * 0.98)); SG.bulge.lookAt(p.clone().add(tg));
    SG.bulge.scale.setScalar(1 + 0.12 * Math.sin(t * 12));
    SG.crumbs.forEach((c, i) => { const base = 0.12 + (i / 12) * 0.8, uu = Math.max(base, u * 0.98 + 0.02 + i * 0.004); c.visible = true; placeOnCurve(c, Math.min(1, uu), 0.05 + 0.08 * Math.sin(t * 8 + i)); if (uu >= 1) c.position.x += (t - w1) * 2; });
    SG.clock.visible = t < T('your gut') + 0.3; SG.clock.scale.setScalar(Math.max(0.001, popIn(t, T('two') - 0.15, 2.4, 0.5)));
    SG.clock.mh.rotation.z = -(t - sc.T.at) * 9; SG.clock.hh.rotation.z = -(t - sc.T.at) * 0.75; SG.clock.lookAt(SG.clock.position.clone().add(v3(0, 0, 1)));
    SG.sign.visible = false;
    SG.gcrew.forEach((w, i) => { const uu = clamp(u * 0.98 - 0.08 - i * 0.06); w.root.visible = t > w0; placeOnCurve(w.root, uu, 0.3); w.root.scale.setScalar(0.62); w.root.rotation.y = Math.atan2(SG.curve.getTangentAt(uu).x, SG.curve.getTangentAt(uu).z); poseBlob(w, t, { walk: 1, speed: 11, mood: 'smile', seed: 5 + i }); w.broom.rotation.z = Math.sin(t * 12 + i) * 0.5; });
    const look = [0, 1.0, 0.6], k = ease.inOut(clamp(lt / 12));
    return { world: 'gut', cam: cam(look, mix(-0.2, 0.2, k), mix(17, 15.5, k), mix(11, 9.5, k)), bg: ['#ffc078', '#fff9db'] };
  },
  ui(ctx, sc, t) {
    bigText(ctx, t, '2 HOURS', 540, 330, T('two') - 0.1, T('your gut') + 0.2, { size: 140 });
    bigText(ctx, t, 'SWEEP!', 540, 330, T('sweep') - 0.05, T('wave') + 0.4, { size: 150, col: '#ffffff' });
    const u = waveAt(t, T('wave') - 0.2, T('crumbs') + 0.6); if (u > 0 && u < 1) { const p = SG.curve.getPointAt(u * 0.98); pinTag(ctx, t, [p.x, p.y + 0.9, p.z], 'SQUEEZE WAVE', T('wave'), T('crumbs') - 0.1, { bg: '#f06595', fg: '#fff' }); }
    pinTag(ctx, t, [3.0, 1.6, 2.0], 'CRUMBS + BACTERIA', T('crumbs'), sc.T.end, { bg: SUN });
  },
  review: (sc) => [T('hours'), T('sweep') + 0.2, T('rolls'), T('intestines') + 0.5, T('bacteria') + 0.4],
};

CYKIT.scenes.name = {
  sfx(sc, S) { S('whooshDown', sc.T.at + 0.05); S('stamp', T('migrating')); S('stamp', T('motor')); S('stamp', T('complex')); },
  frame(sc, t, lt) {
    SG.sign.visible = true; const k = spring(t, sc.T.at, 1.8, 0.5); SG.sign.position.set(0, mix(-4, 0.2, k), 1.6); SG.sign.rotation.z = (1 - k) * 0.3; drawSign(t);
    SG.clock.visible = false;
    const u = 0.35 + 0.6 * clamp(lt / 3.2); SG.bulge.visible = true; const p = placeOnCurve(SG.bulge, u); SG.bulge.lookAt(p.clone().add(SG.curve.getTangentAt(u)));
    SG.crumbs.forEach((c) => (c.visible = false));
    SG.gcrew.forEach((w, i) => { w.root.visible = true; w.root.position.set(-1.0 + i * 2.0, 0.27, 3.4); w.root.rotation.y = 0; w.root.scale.setScalar(0.55); poseBlob(w, t, { wave: i ? 'L' : 'R', hop: Math.abs(Math.sin(t * 6 + i)) * 0.15, mood: 'smile', seed: 7 + i }); w.broom.rotation.z = 0; });
    const look = [0, 2.4, 1.4];
    return { world: 'gut', cam: cam(look, mix(0.1, -0.05, clamp(lt / 3)), 14, 3.8), bg: ['#ffc078', '#fff9db'] };
  },
  review: (sc) => [T('complex') + 0.4],
};

CYKIT.scenes.loud = {
  sfx(sc, S) { S('muffledS', T('muffled') - 0.1); S('pin', T('empty')); S('bubbles', T('gas') - 0.05); S('squelch', T('shoved')); S('growlS', T('Rumble') - 0.15); S('stamp', T('Rumble')); },
  frame(sc, t, lt) {
    const te = T('empty') - 0.1, full = t < te, wx = mix(-4.2, 4.2, ((t - sc.T.at) * 0.45) % 1);
    SG.squeeze.position.x = wx; const sq = 0.75; SG.squeeze.scale.set(1, sq, sq);
    const fk = full ? 1 : 1 - clamp((t - te) * 3);
    SG.food.forEach((f, i) => { f.visible = fk > 0.02; const x = -3.4 + (i / 15) * 6.8, near = Math.exp(-Math.pow((x - wx) / 0.8, 2)); f.position.set(x + near * 0.4, 1.3 + 0.35 * Math.sin(i * 2.1) * (1 - near * 0.6), 0.35 * Math.cos(i * 1.7)); f.rotation.set(i, i * 2, t * 0.5); f.scale.setScalar(fk); });
    const gk = clamp((t - te - 0.1) * 2);
    SG.gas.forEach((g, i) => { g.visible = gk > 0.02; const x = ((i / 12) * 7 + (t - te) * 2.2) % 7 - 3.5, near = Math.exp(-Math.pow((x - wx) / 0.9, 2)); g.position.set(x, 1.95 + 0.2 * Math.sin(t * 3 + i) - near * 0.3, 0.3 * Math.sin(i)); g.scale.setScalar(0.42 * gk * (1 - 0.4 * near)); });
    SG.liquid.visible = gk > 0.02; SG.liquid.position.set(wx + 0.9, 0.8, 0); SG.liquid.scale.set(1.4 * gk + 0.001, 0.3 * gk + 0.001, 0.8 * gk + 0.001);
    const tr = T('Rumble') - 0.1, rum = t > tr && t < tr + 0.9;
    if (full) ringsAt(SG.trings, t, T('muffled') - 0.1, [0, 1.6, 1.2], { r0: 0.3, r1: 0.6, life: 0.5 }); else ringsAt(SG.trings, t, tr, [0, 1.6, 1.2], { r0: 0.6, r1: 4, gap: 0.12, life: 0.7 });
    const look = [0, 1.5, 0];
    return { world: 'tube', cam: cam(look, mix(1.0, 0.8, clamp(lt / 8)), mix(13, 12, clamp(lt / 8)), 3.6), bg: rum ? ['#7048e8', '#ffdeeb'] : ['#b197fc', '#fff0f6'], shake: rum ? 0.18 * (1 - (t - tr) / 0.9) : 0 };
  },
  ui(ctx, sc, t) {
    pinTag(ctx, t, [0, 2.9, 0], 'FULL: MUFFLED', T('food#2') - 0.05, T('empty') - 0.15, { bg: '#ffffff' });
    pinTag(ctx, t, [0, 2.9, 0], 'EMPTY: GAS + LIQUID', T('gas') - 0.05, T('Rumble') - 0.15, { bg: '#4dabf7', fg: '#fff' });
    stamp(ctx, t, 'RUMBLE!', 540, 420, T('Rumble') - 0.05, sc.T.end, { size: 140, col: '#c2255c' });
  },
  review: (sc) => [T('muffled') + 0.2, T('gas') + 0.5, T('Rumble') + 0.3],
};

CYKIT.scenes.again = {
  sfx(sc, S) { S('alarm', T('comes') - 0.1); S('squelch', T('back')); S('tick', T('hour')); S('pin', T('half')); },
  frame(sc, t, lt) {
    SG.sign.visible = false; SG.crumbs.forEach((c) => (c.visible = false));
    SG.clock.visible = true; SG.clock.position.set(0, 3.0, 1.0); SG.clock.scale.setScalar(1.5 * Math.max(0.001, popIn(t, sc.T.at, 2.2, 0.5)));
    const ring = t > T('comes') - 0.1 && t < T('comes') + 0.8; SG.clock.rotation.set(0, 0, ring ? Math.sin(t * 50) * 0.12 : 0);
    SG.clock.mh.rotation.z = -lt * 6; SG.clock.hh.rotation.z = -lt * 0.5;
    const u = clamp((t - T('wave#2') + 0.2) / 3.2); SG.bulge.visible = true; const p = placeOnCurve(SG.bulge, u * 0.98); SG.bulge.lookAt(p.clone().add(SG.curve.getTangentAt(u * 0.98)));
    SG.gcrew.forEach((w, i) => { const uu = clamp(u * 0.98 - 0.08 - i * 0.06); placeOnCurve(w.root, uu, 0.3); w.root.scale.setScalar(0.62); poseBlob(w, t, { walk: 1, speed: 11, seed: 5 + i }); });
    const look = [0, 1.8, 0.6];
    return { world: 'gut', cam: cam(look, mix(0.2, -0.1, clamp(lt / 5)), 16, 6), bg: ['#ffc078', '#fff9db'], shake: ring ? 0.05 : 0 };
  },
  ui(ctx, sc, t) { bigText(ctx, t, 'EVERY 90 MIN', 540, 330, T('every') - 0.1, sc.T.end, { size: 110 }); stamp(ctx, t, 'STILL EMPTY?', 540, 1230, T('still') - 0.1, T('comes') + 0.2, { size: 70 }); },
  review: (sc) => [T('still') + 0.2, T('every') + 0.5],
};

CYKIT.scenes.end = {
  sfx(sc, S) { S('pin', T('hunger')); S('bagS', T('taking') - 0.2); S('binS', T('trash') - 0.05); S('stamp', T('trash')); },
  frame(sc, t, lt) {
    SG.st.root.position.set(-0.8, 0.27, -0.6); SG.st.root.rotation.y = 0.3;
    poseBlob(SG.st, t, { mood: 'smile', wave: t > T('trash') ? 'L' : null, hop: Math.abs(Math.sin(t * 4)) * 0.05, look: [0.6, 0], seed: 1 });
    ringsAt(SG.rings, t, -10, [0, 0, 0]);
    const tt = T('trash') - 0.2, walk = clamp((t - sc.T.at) / (tt - 0.4 - sc.T.at));
    SG.crew.forEach((w, i) => {
      w.root.visible = true; w.root.scale.setScalar(0.65);
      if (i === 0) { w.root.position.set(mix(-0.4, 1.7, ease.inOut(walk)), 0.27, 1.2); w.root.rotation.y = 1.3; poseBlob(w, t, { walk: walk < 1 ? 1 : 0, speed: 10, hold: true, mood: 'smile', seed: 3 }); }
      else { w.root.position.set(-2.6 + i * 0.6, 0.27, 1.8); w.root.rotation.y = 0.4; poseBlob(w, t, { wave: 'R', mood: 'smile', seed: 3 + i }); }
      w.broom.visible = i !== 0;
    });
    const w0 = SG.crew[0].root.position, toss = prog(t, tt - 0.1, tt + 0.35);
    SG.bag.visible = toss < 1; SG.bag.position.set(mix(w0.x + 0.35, 2.6, toss), mix(0.95, 1.4, toss) + Math.sin(toss * Math.PI) * 1.1, mix(1.2, 0.9, toss));
    SG.lid.rotation.z = toss > 0 && toss < 1 ? 1.4 : t > tt + 0.35 ? 1.4 * (1 - spring(t, tt + 0.35, 3, 0.4)) : 0;
    const look = [0.6, 1.7, 0.4];
    return { world: 'belly', cam: cam(look, mix(-0.15, 0.1, clamp(lt / 3.5)), 14, 3.4), bg: ['#8ce99a', '#fff9db'] };
  },
  ui(ctx, sc, t) { headline(ctx, t, ["IT'S TAKING OUT", 'THE TRASH'], T('taking') - 0.1, 1e9, { cols: ['#ffffff', SUN], size: 96 }); },
  review: (sc) => [T('hunger') + 0.2, T('trash'), END_HIT + 0.4],
};
