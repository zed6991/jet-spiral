// Clay kit: "Goosebumps Are a Ghost" (shorts/goosebumps).
// Worlds: arm (giant forearm, popping bumps, fur ghost, furry ancestor), skin (cross-section: muscle pulls a hair upright),
// cat (fur puffs, warm-air shell, scared puff-up), human (sheds fur, keeps muscles), mouse (nerves zap, fur regrows),
// song (shiver + music, ghost fur coat).
'use strict';

const GB = {};
const SKIN = 0xffcfb3, SKIN_D = 0xf4b393;
const T = (s) => cue(s);

// fur: cones on an ellipsoid around a blob body; stand(k) lifts them from flat to upright
function furCoat(parent, n, o = {}) {
  const mat = o.mat ?? clayMat(o.col ?? 0x9c6644, { sheenColor: 0xffe0c0 }), geo = new THREE.ConeGeometry(o.r ?? 0.06, o.len ?? 0.28, 10);
  const c = o.center ?? [0, 0.92, 0], ax = o.axes ?? [0.5, 0.78, 0.5], list = [], up = v3(0, 1, 0);
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n, rr = Math.sqrt(1 - y * y), a = i * 2.39996, d = v3(Math.cos(a) * rr, y, Math.sin(a) * rr);
    if (o.skipFace && d.z > 0.45 && d.y > -0.05 && d.y < 0.75) continue;
    if (d.y < (o.minY ?? -0.6)) continue;
    const g = new THREE.Group(); g.position.set(c[0] + d.x * ax[0], c[1] + d.y * ax[1], c[2] + d.z * ax[2]);
    g.quaternion.setFromUnitVectors(up, d.clone().normalize()); parent.add(g);
    const tilt = new THREE.Group(); g.add(tilt);
    const m = mesh(geo, mat); m.position.y = (o.len ?? 0.28) / 2; m.castShadow = false; tilt.add(m);
    list.push({ g, tilt, m, seed: hash(i * 7 + (o.seed ?? 0)) });
  }
  return { list, mat, set(stand, len = 1, t = 0, fly = 0) {
    for (const f of list) {
      f.tilt.rotation.x = (1 - stand) * 1.25 + Math.sin(t * 3 + f.seed * 9) * 0.06;
      f.m.scale.set(1, Math.max(0.001, len * (0.8 + f.seed * 0.4)), 1);
      if (fly > 0) { const k = clamp(fly * 1.4 - f.seed * 0.4); f.g.visible = k < 1; f.tilt.position.set(0, k * 2.5, 0); f.tilt.rotation.z = k * 4 * (f.seed - 0.5); }
      else { f.g.visible = len > 0.01; f.tilt.position.set(0, 0, 0); f.tilt.rotation.z = 0; }
    }
  } };
}
function ghost() {
  const g = new THREE.Group(), m = clayMat(0xffffff, { transparent: true, opacity: 0.88, rough: 0.4, emissive: 0xdfe9ff, glow: 0.25 });
  ball(0.8, m, 0, 1.2, 0, g).scale.set(0.8, 0.85, 0.8);
  const skirt = mesh(new THREE.CylinderGeometry(0.8, 0.95, 1.0, 48, 1, true), m); skirt.position.y = 0.7; g.add(skirt);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; ball(0.2, m, Math.cos(a) * 0.86, 0.2, Math.sin(a) * 0.86, g); }
  const em = clayMat(0x1a1f3d, { rough: 0.2, clearcoat: 1 });
  for (const s of [-1, 1]) { const e = ball(1, em, s * 0.28, 1.35, 0.7, g); e.scale.set(0.11, 0.16, 0.06); }
  const mo = ball(1, em, 0, 1.05, 0.74, g); mo.scale.set(0.12, 0.14, 0.05);
  const fur = furCoat(g, 70, { center: [0, 1.25, 0], axes: [0.66, 0.7, 0.66], mat: m, minY: 0.2, len: 0.32 }); fur.set(1, 1);
  return g;
}
function hairFollicle(parent, x) {
  const g = new THREE.Group(); g.position.set(x, 0, 0); parent.add(g);
  const pivot = new THREE.Group(); pivot.position.set(0, 1.2, 0.9); g.add(pivot);
  const hair = capsule(0.045, 1.6, clayMat(0x5a3b2b), pivot); hair.position.y = 0.55;
  const bulb = ball(0.12, clayMat(0x8a5a3b), 0, -0.25, 0, pivot);
  const mus = new THREE.Group(); mus.position.set(0.45, 0.7, 0.9); g.add(mus);
  const mm = capsule(0.11, 0.45, clayMat(0xff6b6b, { emissive: 0xff6b6b, glow: 0 }), mus); mm.position.y = 0.32;
  const bump = ball(0.35, clayMat(SKIN, { sheenColor: 0xffe8dc }), 0, 1.75, 0.35, g); bump.scale.set(0.4, 0.01, 0.4);
  return { pivot, mus, mm, bump };
}

CYKIT.wipe = '#3b5bdb';
CYKIT.hook = { lines: ['GOOSEBUMPS', 'ARE A GHOST'], until: 'Get cold-0.3', cols: ['#ffffff', SUN], at: 0.05 };

CYKIT.build = (CY) => {
  // ---- arm
  const A = CY.world('arm');
  A.add(island(6.4, { top: 0xd0ebff, side: 0x91c4f2 }));
  const arm = new THREE.Group(); arm.position.set(0.2, 1.0, 0.4); arm.rotation.y = -0.85; A.add(arm);
  const fa = capsule(0.9, 5.4, clayMat(SKIN, { sheenColor: 0xffe8dc }), arm); fa.rotation.z = Math.PI / 2;
  const hand = ball(1.05, clayMat(SKIN), 3.5, 0, 0, arm); hand.scale.set(1.0, 0.75, 1.05);
  GB.bumps = []; GB.hairs = [];
  for (let i = 0; i < 70; i++) {
    const x = -2.9 + hash(i) * 5.6, a = (hash(i + 30) - 0.5) * 2.2, p = v3(x, Math.cos(a) * 0.9, Math.sin(a) * 0.9);
    const b = ball(0.13, clayMat(SKIN_D, { sheenColor: 0xffe8dc }), p.x, p.y, p.z, arm); b.castShadow = false; GB.bumps.push({ b, d: hash(i + 99) });
    if (i % 2 === 0) { const h = new THREE.Group(); h.position.copy(p); h.quaternion.setFromUnitVectors(v3(0, 1, 0), v3(0, p.y, p.z).normalize()); arm.add(h);
      const hm = capsule(0.018, 0.32, clayMat(0x5a3b2b), h); hm.position.y = 0.18; hm.castShadow = false; GB.hairs.push({ h, hm, d: hash(i + 7) }); }
  }
  GB.ghost = ghost(); A.add(GB.ghost);
  GB.anc = blob({ body: 0x8a5a3b, limb: 0x7a4b2e, hand: 0xd9a37b, legCol: 0x6b3f25, feet: 0xd9a37b, blush: false, scale: 1.25 }); A.add(GB.anc.root);
  GB.ancFur = furCoat(GB.anc.body, 220, { col: 0x8a5a3b, skipFace: true, len: 0.32, seed: 1 });
  for (const [x, z, s] of [[-4.4, -2.6, 1.0], [4.5, -2.2, 0.85]]) A.add(pine(x, z, s));
  // ---- skin cross-section
  const S = CY.world('skin');
  S.add(island(5.6, { top: 0xd0ebff, side: 0x91c4f2 }));
  const blk = new THREE.Group(); blk.position.set(0, 0.2, 0); S.add(blk); GB.blk = blk;
  const low = roundBox(5.2, 1.0, 1.6, 0.15, clayMat(0xffe0cc)); low.position.y = 0.6; blk.add(low);
  const top = roundBox(5.3, 0.45, 1.65, 0.15, clayMat(SKIN, { sheenColor: 0xffe8dc })); top.position.y = 1.35; blk.add(top);
  GB.foll = [-1.6, 0, 1.6].map((x) => hairFollicle(blk, x));
  GB.snow = sparkleSet(S, 30, 0xffffff, 0.05);
  // ---- cat
  const C = CY.world('cat');
  C.add(island(5.8, { top: 0xffe8cc, side: 0xf4b393 }));
  GB.cat = blob({ body: 0xffa94d, limb: 0xf08c2e, hand: 0xffe8cc, legCol: 0xf08c2e, feet: 0xffe8cc, ears: 'cat', earCol: 0xffa94d, tail: 0.8, tailCol: 0xf08c2e, belly: 0xfff3e0 }); C.add(GB.cat.root);
  GB.catFur = furCoat(GB.cat.body, 240, { col: 0xffa94d, skipFace: true, len: 0.3, seed: 2 });
  GB.warm = ball(1, clayMat(0xff922b, { transparent: true, opacity: 0.18, emissive: 0xff922b, glow: 0.5 }), 0, 0.95, 0, C); GB.warm.castShadow = false;
  GB.waves = sparkleSet(C, 16, 0xffc078, 0.06);
  for (const [x, z, s] of [[-4.1, -2.4, 0.9], [4.0, -2.6, 0.8]]) C.add(roundTree(x, z, s, 0x8fd3a8));
  // ---- human
  const Hm = CY.world('human');
  Hm.add(island(5.8, { top: 0xd3f9d8, side: 0x8ce99a }));
  GB.man = blob({ body: SKIN, limb: SKIN_D, hand: SKIN, legCol: 0x4263eb, feet: 0xffffff, tuft: 0x5a3b2b, sheen: 0xffe8dc }); Hm.add(GB.man.root);
  GB.manFur = furCoat(GB.man.body, 220, { col: 0x8a5a3b, skipFace: true, len: 0.3, seed: 3 });
  GB.mus = [];
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const m = ball(1, clayMat(0xff6b6b, { emissive: 0xff6b6b, glow: 0 }), s * (0.44 + 0.02 * i), 0.72 + i * 0.16, 0.18 - i * 0.05, GB.man.body); m.scale.set(0.05, 0.05, 0.05); m.castShadow = false; GB.mus.push(m); }
  // ---- mouse lab
  const M = CY.world('mouse');
  M.add(island(5.4, { top: 0xe5dbff, side: 0xb197fc }));
  GB.mouse = blob({ body: 0xadb5bd, limb: 0x9aa1aa, hand: 0xffc9d6, legCol: 0x9aa1aa, feet: 0xffc9d6, ears: 'mouse', earCol: 0xadb5bd, tail: 1.0, tailCol: 0xffc9d6, belly: 0xf1f3f5, scale: 1.1 }); M.add(GB.mouse.root);
  GB.mouseFur = furCoat(GB.mouse.body, 200, { col: 0xadb5bd, skipFace: true, len: 0.26, seed: 4 });
  const nerve = []; for (let i = 0; i <= 20; i++) { const u = i / 20; nerve.push(v3(Math.sin(u * 9) * 0.08, 0.5 + u * 0.95, -0.47 - Math.sin(u * Math.PI) * 0.08)); }
  GB.nerve = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(nerve), 64, 0.04, 10), clayMat(0xffe066, { emissive: 0xffe066, glow: 0 }), false); GB.mouse.body.add(GB.nerve);
  const fl = new THREE.Group(); fl.position.set(2.2, 0.2, -0.6); M.add(fl);
  const fb = ball(0.6, glossMat(0xc5f6fa, { opacity: 0.6 }), 0, 0.6, 0, fl); fb.castShadow = false;
  const fn = capsule(0.18, 0.6, glossMat(0xc5f6fa, { opacity: 0.6 }), fl); fn.position.y = 1.3;
  const liq = ball(0.45, clayMat(0x63e6be, { emissive: 0x63e6be, glow: 0.3 }), 0, 0.5, 0, fl); liq.scale.set(0.5, 0.35, 0.5);
  GB.zaps = sparkleSet(M, 12, 0xffe066, 0.05);
  // ---- song
  const G = CY.world('song');
  G.add(island(5.8, { top: 0xffd6e0, side: 0xe9a8b8 }));
  GB.fan = blob({ body: SKIN, limb: SKIN_D, hand: SKIN, legCol: 0x4263eb, feet: 0xffffff, tuft: 0x5a3b2b, scarf: 0x74c0fc, sheen: 0xffe8dc }); G.add(GB.fan.root);
  const hp = mesh(new THREE.TorusGeometry(0.52, 0.06, 12, 48, Math.PI), clayMat(0x343a40)); hp.position.set(0, 1.3, 0); GB.fan.body.add(hp);
  for (const s of [-1, 1]) { const cup = ball(1, clayMat(0xff6b6b), s * 0.52, 1.28, 0, GB.fan.body); cup.scale.set(0.1, 0.18, 0.16); }
  GB.fanBumps = []; for (let i = 0; i < 26; i++) { const y = 0.6 + hash(i) * 0.7, a = (hash(i + 4) - 0.5) * 2.6; const b = ball(0.06, clayMat(SKIN_D), Math.sin(a) * 0.47, y, Math.cos(a) * 0.47, GB.fan.body); b.castShadow = false; GB.fanBumps.push({ b, d: hash(i + 2) }); }
  GB.coat = furCoat(GB.fan.body, 260, { mat: clayMat(0xffffff, { transparent: true, opacity: 0.5, emissive: 0xdfe9ff, glow: 0.6 }), skipFace: true, len: 0.42, axes: [0.62, 0.9, 0.62], seed: 5 });
  GB.gsnow = sparkleSet(G, 24, 0xffffff, 0.05);
};

// ---------------------------------------------------------------- scenes

const cam = (look, ang, dist, h, fov = 40) => ({ pos: orbit(look, ang, dist, h), look, fov });

CYKIT.scenes.hook = {
  sfx(sc, S) { S('bumps', 0.15); S('bumps', T('Goosebumps') - 0.05); S('ghostS', T('ghost') - 0.1); S('stamp', 0.1); S('fluff', T('ancestors')); S('pin', T('fur') - 0.05); },
  frame(sc, t) {
    const b1 = 0.15, b2 = T('Goosebumps') - 0.05;
    GB.bumps.forEach(({ b, d }) => { const k = Math.max(popIn(t, b1 + d * 0.5, 3, 0.45), popIn(t, b2 + d * 0.4, 3, 0.45)); b.scale.set(0.13, 0.13 * Math.max(0.05, k), 0.13); });
    GB.hairs.forEach(({ h, hm, d }) => { const k = clamp(popIn(t, b1 + d * 0.5, 2.5, 0.6)); hm.rotation.x = (1 - k) * 1.3; });
    const tg = T('ghost') - 0.2, gk = ease.out(prog(t, tg, tg + 1.0));
    GB.ghost.visible = t > tg; GB.ghost.position.set(-0.9, 1.2 + gk * 1.5 + Math.sin(t * 3) * 0.1, 1.2); GB.ghost.scale.setScalar(Math.max(0.001, popIn(t, tg, 2, 0.6)) * 0.95); GB.ghost.rotation.z = Math.sin(t * 2.4) * 0.12;
    const ta = T('ancestors') - 0.1, ak = popIn(t, ta, 2, 0.55);
    GB.anc.root.visible = t > ta; GB.anc.root.position.set(2.3, mix(-2.5, 0.27, clamp(ak)), -1.4); GB.anc.root.rotation.y = -0.35;
    poseBlob(GB.anc, t, { wave: 'R', mood: 'smile', look: [-0.5, 0], seed: 2 }); GB.ancFur.set(0.7, 1, t);
    const look = [mix(0, 0.5, ease.inOut(prog(t, ta - 0.3, ta + 0.8))), mix(1.3, 2.0, gk), 0.4];
    return { world: 'arm', cam: cam(look, mix(0.25, 0.1, ease.inOut(clamp(t / 5))), mix(9, 13, ease.inOut(clamp(t / 5))), mix(4.2, 4.4, ease.inOut(clamp(t / 5)))), bg: ['#a5d8ff', '#fff4e6'] };
  },
  ui(ctx, sc, t) { pinTag(ctx, t, [2.3, 3.3, -1.4], 'ANCESTORS', T('ancestors'), sc.T.end, { bg: SUN }); },
  review: () => [0.4, 1.2, 2.4, 4.4],
};

CYKIT.scenes.section = {
  sfx(sc, S) { S('wind', sc.T.at); S('pin', T('muscle')); S('pull', T('pulls') - 0.05); S('pin', T('upright') + 0.1); },
  frame(sc, t, lt) {
    const tp = T('pulls') - 0.05, k = spring(t, tp, 2.2, 0.55);
    GB.foll.forEach((f, i) => {
      const ki = spring(t, tp + i * 0.08, 2.2, 0.55);
      f.pivot.rotation.z = mix(1.15, 0.1, ki); f.mus.rotation.z = mix(-0.9, -0.3, ki); f.mm.scale.set(1 + 0.4 * clamp(ki), mix(1, 0.6, clamp(ki)), 1 + 0.4 * clamp(ki));
      f.mm.material.emissiveIntensity = t > T('muscle') - 0.1 ? 0.35 + 0.25 * Math.sin(t * 8) : 0;
      f.bump.scale.set(0.4, Math.max(0.01, 0.28 * ki), 0.4);
    });
    GB.snow.forEach((s, i) => { s.visible = true; const u = ((lt * 0.5 + hash(i)) % 1); s.position.set((hash(i + 3) - 0.5) * 9 + Math.sin(lt * 2 + i) * 0.3 - u * 1.5, 6 - u * 6, (hash(i + 9) - 0.5) * 5); });
    const look = [0, 1.7, 0];
    return { world: 'skin', cam: cam(look, mix(0.25, 0.05, ease.inOut(clamp(lt / 3))), mix(13, 11.5, ease.inOut(clamp(lt / 3))), 2.2), bg: ['#74c0fc', '#e7f5ff'], hemi: [0xd0ebff, 0xa5d8ff] };
  },
  ui(ctx, sc, t) {
    bigText(ctx, t, 'COLD!', 540, 330, sc.T.at + 0.05, T('muscle') - 0.1, { size: 150, col: '#a5d8ff' });
    pinTag(ctx, t, [0.45, 0.5, 0.9], 'TINY MUSCLE', T('muscle'), sc.T.end, { bg: '#ff6b6b', fg: '#fff', dy: 80 });
    pinTag(ctx, t, [0, 3.3, 0.9], 'UPRIGHT!', T('upright'), sc.T.end, { bg: SUN });
  },
  review: (sc) => [T('muscle') + 0.3, T('upright') + 0.4],
};

CYKIT.scenes.cat = {
  sfx(sc, S) { S('fluff', T('puffs') - 0.05); S('warmS', T('warm')); S('stamp', T('Scared')); S('hiss', T('puffs#2') - 0.05); S('fluff', T('puffs#2')); S('pin', T('twice')); },
  frame(sc, t, lt) {
    const p1 = spring(t, T('puffs') - 0.1, 2.2, 0.6), sc2 = T('Scared') - 0.05, p2 = spring(t, T('puffs#2') - 0.1, 2.4, 0.45);
    GB.catFur.set(mix(0.15, 0.9, clamp(p1)), mix(0.8, 1.15, clamp(p1)) + 0.5 * clamp(p2), t);
    const big = 1 + 0.9 * clamp(p2) + 0.1 * Math.max(0, p2 - 1);
    GB.cat.root.position.set(0, 0.27, 0.3); GB.cat.root.scale.setScalar(big); GB.cat.root.rotation.y = 0.15;
    const scared = t > sc2;
    poseBlob(GB.cat, t, { mood: scared ? 'o' : 'smile', armsUp: scared ? 0.35 : 0, shiver: scared && t < T('puffs#2') ? 1 : 0, hop: scared ? Math.max(0, Math.sin(clamp((t - sc2) / 0.4) * Math.PI)) * 0.4 : 0, look: [0, 0.2], seed: 4 });
    const wk = clamp(spring(t, T('warm') - 0.1, 1.6, 0.8)) * (1 - prog(t, sc2 - 0.2, sc2 + 0.1));
    GB.warm.visible = wk > 0.01; GB.warm.scale.set(0.95 * wk + 0.001, 1.15 * wk + 0.001, 0.95 * wk + 0.001); GB.warm.position.y = 0.95;
    GB.waves.forEach((w, i) => { w.visible = wk > 0.3; const a = (i / 16) * TAU + t * 0.8; w.position.set(Math.cos(a) * 1.0, 0.95 + Math.sin(a * 2 + t * 3) * 0.6, Math.sin(a) * 1.0 + 0.3); });
    const look = [0, mix(1.2, 1.9, clamp(p2)), 0.3];
    return { world: 'cat', cam: cam(look, mix(-0.2, 0.15, ease.inOut(clamp(lt / 7.7))), mix(7, 10.5, clamp(p2)), mix(2.6, 3.4, clamp(p2))), bg: scared ? ['#5f3dc4', '#ffc9c9'] : ['#ffc078', '#fff4e6'], shake: scared && t < T('puffs#2') ? 0.03 : 0 };
  },
  ui(ctx, sc, t) {
    pinTag(ctx, t, [0, 2.4, 0.3], 'WARM AIR', T('warm'), T('Scared') - 0.1, { bg: '#ff922b', fg: '#fff' });
    stamp(ctx, t, 'SCARED?', 540, 360, T('Scared') - 0.05, T('cat') - 0.05, { size: 100, col: '#7048e8' });
    bigText(ctx, t, '2X', 540, 330, T('twice') - 0.05, sc.T.end, { size: 220 });
  },
  review: (sc) => [T('puffs') + 0.5, T('warm') + 0.4, T('Scared') + 0.3, T('twice') + 0.4],
};

CYKIT.scenes.human = {
  sfx(sc, S) { S('shed', T('lost') - 0.05); S('pin', T('kept')); S('power', T('muscles') - 0.1); },
  frame(sc, t, lt) {
    const fly = prog(t, T('lost') - 0.1, T('lost') + 0.9);
    GB.manFur.set(0.6, 1, t, fly);
    GB.man.root.position.set(0, 0.27, 0.4); GB.man.root.rotation.y = 0.2;
    poseBlob(GB.man, t, { mood: fly > 0.5 ? 'o' : 'smile', armsUp: t > T('kept') ? 0.55 : 0, hop: Math.max(0, Math.sin(clamp((t - T('lost')) / 0.5) * Math.PI)) * 0.3, look: [0, 0.3], seed: 6 });
    GB.mus.forEach((m, i) => { const k = popIn(t, T('muscles') - 0.15 + i * 0.03, 3, 0.5); m.scale.setScalar(0.05 + 0.03 * clamp(k)); m.material.emissiveIntensity = 0.6 * clamp(k) * (0.7 + 0.3 * Math.sin(t * 9)); });
    const look = [0, 1.3, 0.4];
    return { world: 'human', cam: cam(look, mix(-0.1, 0.12, ease.inOut(clamp(lt / 2.5))), mix(6.8, 6.0, ease.inOut(clamp(lt / 2.5))), 2.4), bg: ['#b2f2bb', '#fff9db'] };
  },
  ui(ctx, sc, t) { stamp(ctx, t, 'FUR: GONE', 540, 360, T('the fur') - 0.05, T('kept') - 0.05, { size: 90 }); pinTag(ctx, t, [0, 2.1, 0.4], 'KEPT THE MUSCLES', T('muscles') - 0.1, sc.T.end, { bg: '#ff6b6b', fg: '#fff' }); },
  review: (sc) => [T('lost') + 0.5, T('muscles') + 0.3],
};

CYKIT.scenes.lab = {
  sfx(sc, S) { S('squeak', sc.T.at + 0.15); S('pin', T('scientists')); S('zap', T('nerves') - 0.05); S('zap', T('tell') - 0.05); S('fluff', T('grow')); S('pin', T('thicker')); },
  frame(sc, t, lt) {
    const gk = spring(t, T('grow') - 0.1, 1.6, 0.6);
    GB.mouseFur.set(0.75, mix(0.35, 1.45, clamp(gk)), t);
    GB.mouse.root.position.set(-0.5, 0.27, 0.4); GB.mouse.root.rotation.y = 0.4;
    poseBlob(GB.mouse, t, { mood: t > T('grow') ? 'o' : 'smile', hop: Math.abs(Math.sin(t * 5)) * 0.06, look: [0.3, 0.2], seed: 8 });
    const z = t > T('nerves') - 0.1 ? 0.6 + 0.6 * Math.max(0, Math.sin(t * 16)) : 0; GB.nerve.material.emissiveIntensity = z;
    burstParts(GB.zaps, t, T('nerves') - 0.05, [-0.5, 1.6, 0.0], { speed: 1.8, up: 1, grav: 0.4, life: 0.6 });
    const look = [0, 1.3, 0.2];
    return { world: 'mouse', cam: cam(look, mix(0.3, 0.1, ease.inOut(clamp(lt / 3.9))), mix(8.6, 7.4, ease.inOut(clamp(lt / 3.9))), 2.8), bg: ['#d0bfff', '#f8f0fc'] };
  },
  ui(ctx, sc, t) {
    bigText(ctx, t, 'IN MICE', 540, 330, sc.T.at + 0.05, T('nerves') - 0.1, { size: 140, col: '#ffffff' });
    pinTag(ctx, t, [-0.5, 2.6, 0.0], 'SAME NERVES', T('nerves'), T('grow') - 0.1, { bg: SUN });
    pinTag(ctx, t, [-0.5, 2.8, 0.0], 'GROWS BACK THICKER', T('grow'), sc.T.end, { bg: '#ffffff' });
  },
  review: (sc) => [T('nerves') + 0.3, T('thicker') + 0.4],
};

CYKIT.scenes.end = {
  sfx(sc, S) { S('wind', T('cold#2')); S('chord', T('song') - 0.05); S('bumps', T('hits') + 0.1); S('ghostS', T('coat#2') - 0.3); S('fluff', T('coat#2')); S('stamp', T("don't") ); },
  frame(sc, t, lt) {
    const cold = t > T('cold#2') - 0.1 && t < T('song'), song = t > T('song') - 0.1;
    GB.fan.root.position.set(0, 0.27, 0.4); GB.fan.root.rotation.y = 0.15 + Math.sin(t * 2) * 0.1 * (song ? 1 : 0);
    poseBlob(GB.fan, t, { shiver: cold ? 1 : 0, mood: song ? 'o' : cold ? 'sad' : 'smile', armsUp: song ? 0.25 + 0.15 * Math.sin(t * 6) : 0, sleepy: song ? 0.7 : 0, tilt: song ? Math.sin(t * 4) * 0.08 : 0, look: [0, 0.3], seed: 10 });
    const tb = T('hits') + 0.1; GB.fanBumps.forEach(({ b, d }) => b.scale.setScalar(0.06 * clamp(popIn(t, tb + d * 0.4, 3, 0.45))));
    const ck = spring(t, T('coat#2') - 0.35, 1.4, 0.7); GB.coat.set(clamp(ck), clamp(ck) * 1.1, t); GB.coat.mat.opacity = 0.5 * clamp(ck);
    GB.gsnow.forEach((s, i) => { s.visible = cold; const u = ((lt * 0.5 + hash(i)) % 1); s.position.set((hash(i + 3) - 0.5) * 9, 6 - u * 6, (hash(i + 9) - 0.5) * 5); });
    const look = [0, 1.4, 0.4], k = ease.inOut(clamp(lt / 5));
    return { world: 'song', cam: cam(look, mix(0.25, -0.1, k), mix(7.2, 8.6, k), 2.6), bg: cold ? ['#74c0fc', '#e7f5ff'] : ['#f783ac', '#fff0f6'] };
  },
  ui(ctx, sc, t) {
    const song = t > T('song') - 0.1;
    if (song) for (let i = 0; i < 6; i++) { const u = ((t - T('song')) * 0.45 + i / 6) % 1, x = 300 + i * 95 + Math.sin(t * 2 + i) * 40, y = 1150 - u * 600; ctx.save(); ctx.globalAlpha = Math.sin(u * Math.PI); ctx.font = "400 90px 'Archivo Black'"; ctx.fillStyle = ['#7048e8', '#f03e3e', '#1c7ed6'][i % 3]; ctx.textAlign = 'center'; ctx.fillText(i % 2 ? '♪' : '♫', x, y); ctx.restore(); }
    headline(ctx, t, ['A COAT', "YOU DON'T HAVE"], T('coat#2') - 0.1, 1e9, { cols: ['#ffffff', SUN] });
  },
  review: (sc) => [T('cold#2') + 0.3, T('hits') + 0.5, T('coat#2') + 0.6, END_HIT + 0.4],
};
