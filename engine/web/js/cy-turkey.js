// Clay kit: "Turkey Doesn't Make You Sleepy" (shorts/turkey-sleep).
// Worlds: table (diner, roast, live turkey, feast dishes), blame (crowd points at tryptophan), factory (brain makes
// melatonin moons), plates (turkey / chicken / beef with equal bars, sandwich), gate (amino acids crowd the brain door).
'use strict';

const TK = {};
const T = (s) => cue(s);
const TRP = 0x9775fa;

function roast(s = 1) {
  const g = new THREE.Group(); g.scale.setScalar(s);
  const m = clayMat(0xc8792e, { clearcoat: 0.7, sheenColor: 0xffd8a8 });
  ball(1, m, 0, 0.55, 0, g).scale.set(0.85, 0.55, 0.65);
  for (const sx of [-1, 1]) { const d = capsule(0.22, 0.45, m, g); d.position.set(sx * 0.55, 0.65, 0.45); d.rotation.set(-1.1, 0, sx * 0.5); const bone = ball(0.09, clayMat(0xfff4e6), sx * 0.75, 0.95, 0.75, g); bone.scale.set(0.09, 0.09, 0.12); }
  return g;
}
function plate(r = 1.1) { const p = mesh(roundDisc(r, 0.12, 0.06), clayMat(0xffffff, { rough: 0.3, clearcoat: 0.6 })); return p; }
function liveTurkey() {
  const b = blob({ body: 0x9c6644, limb: 0x7f5539, hand: 0xffa94d, legCol: 0xffa94d, feet: 0xffa94d, blush: false, sheen: 0xffd8a8 });
  const tail = new THREE.Group(); tail.position.set(0, 1.0, -0.4); b.body.add(tail);
  [0xe8590c, 0xfab005, 0xd9480f, 0x2f9e44, 0xfab005, 0xe8590c, 0xd9480f].forEach((c, i) => { const a = -1.2 + (i / 6) * 2.4, f = capsule(0.16, 0.9, clayMat(c), tail); f.position.set(Math.sin(a) * 0.55, Math.cos(a) * 0.55, 0); f.rotation.z = -a; });
  const beak = mesh(new THREE.ConeGeometry(0.1, 0.25, 24), clayMat(0xfab005)); beak.rotation.x = Math.PI / 2; beak.position.set(0, 1.12, 0.55); b.body.add(beak);
  const wat = capsule(0.06, 0.18, clayMat(0xf03e3e), b.body); wat.position.set(0.06, 0.96, 0.5);
  b.smile.visible = false; b.smile.scale.setScalar(0.001); b.oMouth.scale.setScalar(0.001); b.frown.scale.setScalar(0.001);
  return b;
}
function trypto(scale = 0.6) { return blob({ body: TRP, limb: 0x845ef7, hand: 0xe5dbff, legCol: 0x7048e8, feet: 0xe5dbff, scale, sheen: 0xd0bfff }); }
function moon() {
  const g = new THREE.Group();
  const c = mesh(new THREE.TorusGeometry(0.42, 0.2, 24, 64, Math.PI * 1.25), clayMat(0xffe066, { emissive: 0xffe066, glow: 0.35 })); c.rotation.z = Math.PI * 0.35; g.add(c);
  return g;
}
function brainLump(s = 1) {
  const g = new THREE.SphereGeometry(1, 96, 64), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); let d = 0.05 * Math.sin(11 * v.x + 4 * Math.sin(7 * v.y)) + 0.04 * Math.sin(10 * v.z + 5 * v.y); d -= 0.12 * Math.exp(-Math.pow(v.x / 0.06, 2)) * Math.max(0, v.y + 0.2); v.multiplyScalar(1 + d); p.setXYZ(i, v.x * 1.25, v.y * 0.95, v.z * 1.05); }
  g.computeVertexNormals(); const m = mesh(g, clayMat(0xff9fb8, { sheenColor: 0xffd6e2 })); m.scale.setScalar(s); return m;
}
function dishes(parent) {
  const d = {};
  d.stuff = new THREE.Group(); parent.add(d.stuff); d.stuff.add(plate(0.7));
  for (let i = 0; i < 14; i++) { const a = hash(i) * TAU, r = hash(i + 3) * 0.45; ball(0.16, clayMat([0xa0522d, 0x8b5a2b, 0x6b8e23][i % 3]), Math.cos(a) * r, 0.15 + (0.45 - r) * 0.8 + hash(i + 9) * 0.1, Math.sin(a) * r, d.stuff); }
  d.pot = new THREE.Group(); parent.add(d.pot); d.pot.add(plate(0.7));
  const mound = ball(1, clayMat(0xfff3d6, { rough: 0.8 }), 0, 0.15, 0, d.pot); mound.scale.set(0.55, 0.5, 0.55);
  const butter = roundBox(0.25, 0.1, 0.25, 0.04, clayMat(0xffe066)); butter.position.y = 0.66; d.pot.add(butter);
  d.pie = new THREE.Group(); parent.add(d.pie);
  const crust = mesh(new THREE.CylinderGeometry(0.7, 0.6, 0.3, 48), clayMat(0xe0a35c)); crust.position.y = 0.15; d.pie.add(crust);
  for (let i = -2; i <= 2; i++) for (const r of [0, Math.PI / 2]) { const st = capsule(0.04, 1.1 - Math.abs(i) * 0.15, clayMat(0xf2c078), d.pie); st.rotation.set(Math.PI / 2, 0, r); st.position.set(r ? 0 : i * 0.22, 0.32, r ? i * 0.22 : 0); }
  d.wine = new THREE.Group(); parent.add(d.wine);
  const gl = mesh(new THREE.LatheGeometry([0, 0.3, 0.32, 0.06, 0.05, 0.28, 0.3, 0.32].map((x, i) => new THREE.Vector2(x, [0, 0, 0.04, 0.08, 0.5, 0.65, 0.9, 1.15][i])), 48), glossMat(0xffffff, { opacity: 0.35 }), false); d.wine.add(gl);
  const wn = mesh(new THREE.CylinderGeometry(0.27, 0.18, 0.25, 48), clayMat(0xc92a2a, { clearcoat: 1 }), false); wn.position.y = 0.72; d.wine.add(wn);
  return d;
}

CYKIT.wipe = '#d9480f';
CYKIT.hook = { lines: ["TURKEY DOESN'T", 'MAKE YOU SLEEPY'], until: 'Everyone-0.3', cols: ['#ffffff', SUN], size: 100 };

CYKIT.build = (CY) => {
  // ---- table
  const A = CY.world('table');
  A.add(island(6.4, { top: 0xffe8cc, side: 0xd9a066 }));
  const tb = roundBox(5.2, 0.3, 2.6, 0.12, clayMat(0xc08552)); tb.position.y = 1.45; A.add(tb);
  const cloth = roundBox(5.3, 0.06, 1.4, 0.03, clayMat(0xff8787)); cloth.position.y = 1.62; A.add(cloth);
  for (const [x, z] of [[-2.3, -1.0], [2.3, -1.0], [-2.3, 1.0], [2.3, 1.0]]) { const l = capsule(0.12, 1.1, clayMat(0xa9714b), A); l.position.set(x, 0.75, z); }
  const p0 = plate(1.0); p0.position.set(0, 1.62, 0); A.add(p0);
  TK.roast = roast(0.85); TK.roast.position.set(0, 1.7, 0); A.add(TK.roast);
  TK.diner = blob({ body: 0x4dabf7, limb: 0x339af0, hand: 0xffd2b8, hat: 'party', hatCol: 0xff6b6b, legCol: 0x364fc7 }); A.add(TK.diner.root);
  TK.turkey = liveTurkey(); A.add(TK.turkey.root);
  TK.d = dishes(A);
  for (const [x, z, s] of [[-4.4, -2.6, 0.9], [4.5, -2.2, 0.8]]) A.add(roundTree(x, z, s, 0xf08c00));
  // ---- blame
  const B = CY.world('blame');
  B.add(island(5.8, { top: 0xfff3bf, side: 0xf0b453 }));
  TK.tr = trypto(0.75); B.add(TK.tr.root);
  TK.spot = mesh(new THREE.CircleGeometry(1.1, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 }), false); TK.spot.rotation.x = -Math.PI / 2; TK.spot.position.y = 0.29; B.add(TK.spot);
  TK.crowd = [0xff6b6b, 0x4dabf7, 0x51cf66, 0xfab005].map((c, i) => { const b = blob({ body: c, hand: 0xffd2b8, legCol: 0x343a40, scale: 0.85 }); B.add(b.root); return b; });
  TK.bturkey = liveTurkey(); B.add(TK.bturkey.root);
  // ---- factory
  const F = CY.world('factory');
  F.add(island(5.8, { top: 0xe5dbff, side: 0xb197fc }));
  TK.brain = brainLump(1.5); TK.brain.position.set(0, 2.6, -0.6); F.add(TK.brain);
  const belt = roundBox(7, 0.25, 1.0, 0.1, clayMat(0x495057)); belt.position.set(0, 0.7, 1.2); F.add(belt);
  for (let i = 0; i < 8; i++) { const r = mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.05, 16), clayMat(0x868e96)); r.rotation.x = Math.PI / 2; r.position.set(-3.2 + i * 0.9, 0.55, 1.2); F.add(r); }
  TK.inT = Array.from({ length: 4 }, () => { const b = ball(0.28, clayMat(TRP), 0, 0, 0, F); return b; });
  TK.moons = Array.from({ length: 4 }, () => { const m = moon(); F.add(m); return m; });
  // ---- plates
  const P = CY.world('plates');
  P.add(island(6.2, { top: 0xffe8cc, side: 0xd9a066 }));
  const lt = roundBox(6.4, 0.3, 2.0, 0.12, clayMat(0xc08552)); lt.position.y = 0.9; P.add(lt);
  TK.foods = [];
  const leg = new THREE.Group(); const lg = capsule(0.25, 0.5, clayMat(0xc8792e, { clearcoat: 0.6 }), leg); lg.rotation.z = 1.2; lg.position.y = 0.3; ball(0.1, clayMat(0xfff4e6), 0.5, 0.15, 0, leg);
  const chick = new THREE.Group(); const ck = capsule(0.22, 0.4, clayMat(0xf4b860, { clearcoat: 0.6 }), chick); ck.rotation.z = 1.2; ck.position.y = 0.28; ball(0.09, clayMat(0xfff4e6), 0.45, 0.13, 0, chick);
  const beef = new THREE.Group(); const bf = ball(1, clayMat(0x8b3a2b, { clearcoat: 0.5 }), 0, 0.2, 0, beef); bf.scale.set(0.6, 0.18, 0.42); const fat = mesh(new THREE.TorusGeometry(0.5, 0.05, 10, 48, Math.PI), clayMat(0xfff4e6)); fat.rotation.x = Math.PI / 2; fat.position.y = 0.25; beef.add(fat);
  [leg, chick, beef].forEach((f, i) => { const g = new THREE.Group(); g.position.set(-2.1 + i * 2.1, 1.05, 0.3); P.add(g); g.add(plate(0.8)); f.position.y = 0.08; g.add(f);
    const bar = roundBox(0.6, 1, 0.6, 0.12, clayMat(TRP, { sheenColor: 0xd0bfff })); bar.position.set(0, 0, -0.6); g.add(bar); TK.foods.push({ g, bar }); });
  TK.eater = blob({ body: 0x51cf66, limb: 0x40c057, hand: 0xffd2b8, hat: 'cap', hatCol: 0x1c7ed6, legCol: 0x343a40 }); P.add(TK.eater.root);
  TK.sand = new THREE.Group(); P.add(TK.sand);
  [[0, 0xf2c078], [0.12, 0x8ce99a], [0.2, 0xff8787], [0.3, 0xf2c078]].forEach(([y, c]) => { const s = roundBox(0.7, 0.1, 0.6, 0.04, clayMat(c)); s.position.y = y; TK.sand.add(s); });
  // ---- gate
  const G = CY.world('gate');
  G.add(island(6, { top: 0xffd6e0, side: 0xe9a8b8 }));
  const wall = roundBox(6.4, 3.8, 0.6, 0.3, clayMat(0xff9fb8, { sheenColor: 0xffd6e2 })); wall.position.set(0, 2.1, -1.4); G.add(wall);
  const door = roundBox(1.0, 1.5, 0.2, 0.08, clayMat(0x7048e8)); door.position.set(0, 0.95, -1.05); G.add(door);
  const sign = canvasPanel(2.4, 0.7, 512, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); textCanvas(g, 'BRAIN', w / 2, h / 2 + 4, 110, '#d6336c'); }); sign.position.set(0, 3.25, -1.08); G.add(sign);
  TK.amino = Array.from({ length: 11 }, (_, i) => { const b = blob({ body: [0xff6b6b, 0x4dabf7, 0x51cf66, 0xfab005, 0xff922b, 0x22b8cf][i % 6], hand: 0xffffff, legCol: 0x343a40, scale: 0.55, blush: false }); G.add(b.root); return b; });
  TK.gtr = trypto(0.55); G.add(TK.gtr.root);
};

// ---------------------------------------------------------------- helpers

const cam = (look, ang, dist, h, fov = 40) => ({ pos: orbit(look, ang, dist, h), look, fov });
function tableScene(t, o) {
  TK.roast.visible = o.roast !== false;
  const D = TK.d, show = (g, t0, pos) => { const k = t0 == null ? 0 : popIn(t, t0, 2.4, 0.5); g.visible = k > 0.001; g.position.set(...pos); g.scale.setScalar(Math.max(0.001, k)); };
  show(D.stuff, o.stuff, [-1.6, 1.62, 0.2]); show(D.pot, o.pot, [1.6, 1.62, 0.2]); show(D.pie, o.pie, [-1.0, 1.62, -0.75]); show(D.wine, o.wine, [1.2, 1.62, -0.75]);
}

// ---------------------------------------------------------------- scenes

CYKIT.scenes.hook = {
  sfx(sc, S) { S('yawn', 0.05); S('stamp', 0.1); S('gobble', T("doesn't") - 0.1); S('pop', T("doesn't") - 0.15); S('stamp', T('sleepy') + 0.05); },
  frame(sc, t) {
    tableScene(t, {});
    const yawn = t < 1.0;
    TK.diner.root.position.set(-1.0, 0.27, 2.0); TK.diner.root.rotation.y = 0.2;
    poseBlob(TK.diner, t, { mood: yawn ? 'o' : 'smile', sleepy: yawn ? 0.6 : clamp(1 - (t - 1.0) * 2), armsUp: yawn ? 0.9 : 0, tilt: yawn ? -0.1 : 0, look: [0.3, 0.2], seed: 1 });
    const tp = T("doesn't") - 0.15, k = popIn(t, tp, 2.2, 0.5);
    TK.turkey.root.visible = t > tp; TK.turkey.root.position.set(1.3, mix(-1, 0.27, clamp(k)), 1.7); TK.turkey.root.rotation.y = -0.35; TK.turkey.root.scale.setScalar(Math.max(0.001, k));
    poseBlob(TK.turkey, t, { wave: 'L', hop: Math.abs(Math.sin(t * 5)) * 0.1, look: [-0.4, 0.2], seed: 2 });
    const look = [0.2, 1.7, 1.0], kk = ease.inOut(clamp(t / 1.9));
    return { world: 'table', cam: cam(look, mix(0.3, 0.1, kk), mix(11.5, 13.5, kk), mix(3.2, 3.8, kk)), bg: ['#ffa94d', '#fff4e6'] };
  },
  ui(ctx, sc, t) {
    const [x, y] = pin([-1.0, 2.2, 2.0]); if (t < 1.0) for (let i = 0; i < 3; i++) { const a = popIn(t, 0.1 + i * 0.15); ctx.save(); ctx.globalAlpha = clamp(a); ctx.font = `400 ${60 + i * 16}px 'Archivo Black'`; ctx.fillStyle = '#5c7cfa'; ctx.fillText('Z', x + 60 + i * 50, y - 60 - i * 55); ctx.restore(); }
    stamp(ctx, t, 'NOT GUILTY', 540, 1230, T('sleepy') + 0.05, sc.T.end, { size: 90, col: '#2b8a3e' });
  },
  review: () => [0.3, 0.9, 1.6],
};

CYKIT.scenes.blame = {
  sfx(sc, S) { S('crowd', T('blames') - 0.1); S('pin', T('tryptophan') - 0.05); S('craft', T('amino') - 0.1); S('pop', T('serotonin')); S('pop', T('melatonin')); S('lullaby', T('sleep') - 0.1); },
  frame(sc, t, lt) {
    const tf = T("It's") - 0.1;
    if (t < tf) {
      TK.tr.root.position.set(0, 0.27, 0.6); TK.tr.root.rotation.y = 0;
      poseBlob(TK.tr, t, { mood: 'o', shiver: 1, look: [0, 0.3], seed: 3 });
      TK.crowd.forEach((b, i) => { const a = -1.15 + i * 0.75, r = 2.4; b.root.position.set(Math.sin(a) * r, 0.27, 0.6 - Math.cos(a) * r * 0.6 + 1.6); b.root.lookAt(0, 0.27, 0.6);
        poseBlob(b, t, { point: i % 2 ? 'L' : 'R', mood: 'sad', hop: Math.abs(Math.sin(t * 8 + i)) * 0.1, seed: 5 + i }); });
      TK.bturkey.root.position.set(-2.0, 0.27, -1.0); TK.bturkey.root.rotation.y = 0.6; poseBlob(TK.bturkey, t, { point: 'R', seed: 2 });
      const look = [0, 1.0, 0.8];
      return { world: 'blame', cam: cam(look, mix(0.15, -0.1, clamp(lt / 1.8)), mix(12, 10.5, ease.inOut(clamp(lt / 1.8))), 4.6), bg: ['#ffd43b', '#fff9db'] };
    }
    const fl = t - tf; TK.brain.rotation.y = Math.sin(fl * 0.8) * 0.2; TK.brain.scale.setScalar(1.5 * (1 + 0.04 * Math.sin(t * 6)));
    TK.inT.forEach((b, i) => { const u = (fl * 0.5 + i / 4) % 1; b.visible = u < 0.5; b.position.set(mix(-3.4, -0.4, u * 2), 1.1, 1.2); });
    TK.moons.forEach((m, i) => { const u = (fl * 0.5 + i / 4) % 1; m.visible = u >= 0.5 && t > T('melatonin') - 0.3; m.position.set(mix(0.4, 3.4, (u - 0.5) * 2), 1.35 + Math.sin(t * 3 + i) * 0.08, 1.2); m.rotation.set(0, 0, Math.sin(t * 2 + i) * 0.3); });
    const look = [0, 1.8, 0.4];
    return { world: 'factory', cam: cam(look, mix(-0.12, 0.12, clamp(fl / 3.6)), 13, 3.4), bg: ['#9775fa', '#f3f0ff'] };
  },
  ui(ctx, sc, t) {
    const tf = T("It's") - 0.1;
    if (t < tf) pinTag(ctx, t, [0, 1.9, 0.6], 'TRYPTOPHAN', T('tryptophan') - 0.05, tf, { bg: '#9775fa', fg: '#fff' });
    else {
      pinTag(ctx, t, [0, 4.4, -0.6], 'YOUR BRAIN', T('brain'), T('serotonin') - 0.1, { bg: '#ffffff' });
      pinTag(ctx, t, [-2.4, 1.9, 1.2], 'AMINO ACID', T('amino'), sc.T.end, { bg: '#9775fa', fg: '#fff' });
      pinTag(ctx, t, [2.4, 2.1, 1.2], 'MELATONIN', T('melatonin'), sc.T.end, { bg: SUN });
      bigText(ctx, t, 'SLEEP CHEMICAL', 540, 330, T('sleep') - 0.05, sc.T.end, { size: 96 });
    }
  },
  review: (sc) => [T('tryptophan') + 0.3, T('serotonin'), T('sleep') + 0.4],
};

CYKIT.scenes.compare = {
  sfx(sc, S) { S('fill', T('same') - 0.3); S('ding', T('amount')); S('fill', T('beef') - 0.2); S('ding', T('beef') + 0.2); S('pop', T('Nobody')); S('stamp', T('sandwich')); },
  frame(sc, t, lt) {
    const tg = [sc.T.at + 0.2, T('same') - 0.3, T('beef') - 0.2];
    TK.foods.forEach(({ g, bar }, i) => { const k = spring(t, tg[i], 1.6, 0.6); bar.scale.set(1, Math.max(0.001, 1.6 * k), 1); bar.position.y = 0.8 * k + 0.05; g.rotation.y = Math.sin(t + i) * 0.1; });
    const tn = T('Nobody') - 0.15, ek = popIn(t, tn, 2.2, 0.55);
    TK.eater.root.visible = t > tn; TK.eater.root.position.set(0.3, 0.27, 2.4); TK.eater.root.rotation.y = 0; TK.eater.root.scale.setScalar(Math.max(0.001, ek));
    poseBlob(TK.eater, t, { armsUp: 0.65, mood: 'smile', hop: Math.abs(Math.sin(t * 6)) * 0.12, look: [0, 0.3], seed: 4 });
    TK.sand.visible = t > tn; TK.sand.position.set(1.0, 1.65 + Math.abs(Math.sin(t * 6)) * 0.12, 2.5); TK.sand.rotation.set(0.3, 0.4, 0.2);
    const look = [0, mix(1.6, 1.4, clamp((t - tn) * 2)), mix(0.3, 1.2, clamp((t - tn) * 2))];
    return { world: 'plates', cam: cam(look, mix(0.05, -0.05, clamp(lt / 6)), mix(16, 13, clamp((t - tn) * 1.5)), 3.8), bg: ['#ffc078', '#fff4e6'] };
  },
  ui(ctx, sc, t) {
    ['TURKEY', 'CHICKEN', 'BEEF'].forEach((s, i) => pinTag(ctx, t, [-2.1 + i * 2.1, 1.05, 0.9], s, [sc.T.at + 0.1, T('chicken') - 0.1, T('beef') - 0.1][i], T('Nobody') - 0.2, { size: 40, dy: 50 }));
    bigText(ctx, t, 'SAME AMOUNT', 540, 330, T('same') - 0.1, T('Nobody') - 0.2, { size: 110 });
    stamp(ctx, t, 'WIDE AWAKE', 540, 1230, T('sandwich') - 0.05, sc.T.end, { size: 80, col: '#2b8a3e' });
  },
  review: (sc) => [T('amount') + 0.2, T('beef') + 0.5, T('sandwich') + 0.3],
};

CYKIT.scenes.gate = {
  sfx(sc, S) { S('pin', T('barely')); S('crowd', T('fight') - 0.1); S('boing', T('crowd')); S('boing', T('get') ); S('buzz', T('in') + 0.1); },
  frame(sc, t, lt) {
    const tfight = T('fight') - 0.2;
    TK.amino.forEach((b, i) => { const a0 = (i / 11) * Math.PI, rush = ease.inOut(clamp((t - tfight + i * 0.05) / 0.9));
      const x = mix(Math.cos(a0) * 3.5, (i % 5 - 2) * 0.55, rush), z = mix(2.6 + Math.sin(i) * 0.5, -0.2 + Math.floor(i / 5) * 0.5, rush);
      b.root.position.set(x + Math.sin(t * 9 + i) * 0.05 * rush, 0.27, z); b.root.lookAt(0, 0.27, -1.2); poseBlob(b, t, { walk: rush < 1 ? 1 : 0.4, speed: 12, armsUp: rush * 0.3, mood: 'smile', seed: 10 + i }); });
    const bump = t > T('crowd') ? spring(t, T('crowd'), 2, 0.4) : 0;
    TK.gtr.root.position.set(mix(0.2, 1.8, clamp(bump)), 0.27 + Math.sin(clamp(bump) * Math.PI) * 0.6, mix(0.9, 2.6, clamp(bump))); TK.gtr.root.rotation.y = -0.4;
    poseBlob(TK.gtr, t, { mood: t > T('crowd') ? 'sad' : 'smile', walk: t < tfight ? 0.6 : 0, flail: bump > 0 && bump < 1 ? 1 : 0, look: [-0.3, 0.3], seed: 3 });
    const look = [0.3, 1.3, 0.6];
    return { world: 'gate', cam: cam(look, mix(0.25, 0.05, clamp(lt / 6)), mix(13, 11.5, clamp(lt / 6)), 4.6), bg: ['#f783ac', '#fff0f6'], shake: t > T('crowd') && t < T('crowd') + 0.3 ? 0.06 : 0 };
  },
  ui(ctx, sc, t) {
    pinTag(ctx, t, [0.2, 1.8, 0.9], 'TRYPTOPHAN', sc.T.at + 0.2, T('fight') - 0.1, { bg: '#9775fa', fg: '#fff' });
    stamp(ctx, t, 'BARELY GETS IN', 540, 330, T('barely') - 0.05, T('fight') - 0.1, { size: 80 });
    bigText(ctx, t, 'OUT-PUSHED!', 540, 330, T('crowd'), sc.T.end, { size: 110, col: '#ffffff' });
  },
  review: (sc) => [T('barely') + 0.3, T('crowd') + 0.4, T('in') + 0.3],
};

CYKIT.scenes.feast = {
  sfx(sc, S) { S('pin', T('knocks')); S('ding', T('plate')); S('plop', T('stuffing') - 0.1); S('plop', T('potatoes') - 0.1); S('plop', T('pie') - 0.1); S('clink', T('wine') - 0.1); S('fill', T('carb-heavy') - 0.2); S('snore', T('drowsy') + 0.1); S('stamp', T('carb-heavy')); },
  frame(sc, t, lt) {
    tableScene(t, { stuff: T('stuffing') - 0.15, pot: T('potatoes') - 0.15, pie: T('pie') - 0.15, wine: T('wine') - 0.15 });
    const fat = spring(t, T('carb-heavy') - 0.2, 1.4, 0.6), dz = clamp((t - T('drowsy') + 0.1) * 1.5);
    TK.diner.root.position.set(0, 0.27, 2.2); TK.diner.root.rotation.y = 0; TK.diner.body.scale.set(1 + 0.45 * clamp(fat), 1, 1 + 0.45 * clamp(fat));
    poseBlob(TK.diner, t, { mood: dz > 0 ? 'smile' : t > T('plate') ? 'o' : 'smile', sleepy: dz, tilt: dz * 0.25, hold: dz <= 0, look: [0, -0.3], seed: 1 });
    TK.diner.body.scale.x = (1 + 0.45 * clamp(fat)) * TK.diner.body.scale.x; TK.diner.body.scale.z = (1 + 0.45 * clamp(fat)) * TK.diner.body.scale.z;
    TK.turkey.root.visible = false;
    const look = [0, 1.7, 0.6], zk = ease.inOut(prog(t, T('carb-heavy') - 0.5, T('drowsy')));
    return { world: 'table', cam: cam(look, mix(-0.1, 0.12, clamp(lt / 9)), mix(12.5, 9.5, zk), mix(4.4, 3.2, zk)), bg: dz > 0 ? ['#5f3dc4', '#e5dbff'] : ['#ffa94d', '#fff4e6'] };
  },
  ui(ctx, sc, t) {
    bigText(ctx, t, 'WHAT KNOCKS', 540, 300, sc.T.at + 0.1, T('rest') - 0.1, { size: 110, col: '#ffffff' });
    bigText(ctx, t, 'YOU OUT?', 540, 420, sc.T.at + 0.25, T('rest') - 0.1, { size: 110 });
    stamp(ctx, t, 'THE REST OF THE PLATE', 540, 330, T('rest') - 0.05, T('carb-heavy') - 0.2, { size: 64, col: '#d9480f' });
    bigText(ctx, t, 'CARB OVERLOAD', 540, 330, T('carb-heavy') - 0.1, sc.T.end, { size: 104 });
    if (t > T('drowsy')) { const [x, y] = pin([0, 3.0, 2.2]); for (let i = 0; i < 3; i++) { const u = ((t - T('drowsy')) * 0.8 + i / 3) % 1; ctx.save(); ctx.globalAlpha = Math.sin(u * Math.PI); ctx.font = `400 ${70 + i * 10}px 'Archivo Black'`; ctx.fillStyle = '#ffffff'; ctx.fillText('Z', x + 40 + u * 120, y - u * 220); ctx.restore(); } }
  },
  review: (sc) => [T('plate') + 0.2, T('pie') + 0.3, T('wine') + 0.4, T('drowsy') + 0.4],
};

CYKIT.scenes.end = {
  sfx(sc, S) { S('gobble', sc.T.at + 0.1); S('stamp', T('blamed')); S('snore', T('blamed') + 0.4); },
  frame(sc, t, lt) {
    tableScene(t, { stuff: -1, pot: -1, pie: -1, wine: -1 });
    TK.diner.root.position.set(-1.3, 0.27, 2.2); TK.diner.root.rotation.y = 0.3; TK.diner.body.scale.set(1.3, 1, 1.3);
    poseBlob(TK.diner, t, { sleepy: 1, tilt: 0.25, seed: 1 }); TK.diner.body.scale.set(1.3, TK.diner.body.scale.y, 1.3);
    TK.turkey.root.visible = true; TK.turkey.root.scale.setScalar(1); TK.turkey.root.position.set(1.4, 0.27, 2.0); TK.turkey.root.rotation.y = -0.3;
    poseBlob(TK.turkey, t, { armsUp: 0.5 + 0.1 * Math.sin(t * 4), tilt: Math.sin(t * 3) * 0.1, look: [-0.5, 0.2], seed: 2 });
    const look = [0.1, 1.6, 1.4];
    return { world: 'table', cam: cam(look, mix(0.15, -0.05, clamp(lt / 3)), 10.5, 3.4), bg: ['#ffa94d', '#fff4e6'] };
  },
  ui(ctx, sc, t) { stamp(ctx, t, 'BLAMED', 540, 1230, T('blamed') - 0.05, 1e9, { size: 100 }); headline(ctx, t, ["IT'S THE", 'WHOLE PLATE'], T('blamed') + 0.3, 1e9, { cols: ['#ffffff', SUN] }); },
  review: (sc) => [sc.T.at + 0.5, T('blamed') + 0.6, END_HIT + 0.4],
};
