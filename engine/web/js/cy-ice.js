// Clay kit: "Ice Isn't Slippery Because It Melts" (shorts/ice-slippery).
// Worlds: rink (skater, puddle, chalkboard, kettlebell), lab (computer building ice), mol (one big molecule + shoe sole),
// lattice (sole tugging a molecule wall into a wobbly film), cold (thermometer near absolute zero).
'use strict';

const ICE = {};
const O_COL = 0xff6b6b, H_COL = 0xffffff;

function waterMol(s = 1, oMat) {
  const g = new THREE.Group(); g.scale.setScalar(s);
  ball(0.5, oMat ?? clayMat(O_COL, { sheenColor: 0xffc4c4 }), 0, 0, 0, g);
  const hm = clayMat(H_COL, { rough: 0.4 });
  for (const sx of [-1, 1]) ball(0.32, hm, sx * 0.56, -0.4, 0.05, g);
  return g;
}
function sole(w = 3.2) {
  const g = new THREE.Group();
  const top = roundBox(w, 0.7, 1.5, 0.3, clayMat(0xff7a59, { sheenColor: 0xffc3b0 })); top.position.y = 0.45; g.add(top);
  const base = roundBox(w + 0.1, 0.28, 1.6, 0.12, clayMat(0x3a3f5c, { rough: 0.5 })); g.add(base);
  for (let i = 0; i < 7; i++) { const b = roundBox(0.28, 0.14, 1.4, 0.06, clayMat(0x2b2f47)); b.position.set(-w / 2 + 0.35 + i * ((w - 0.7) / 6), -0.18, 0); g.add(b); }
  return g;
}
// a wall of molecules: rows x cols in the x-y plane (row 0 on top)
function molWall(parent, rows, cols, gap, s) {
  const list = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const oMat = clayMat(O_COL, { sheenColor: 0xffc4c4 }), m = waterMol(s, oMat);
    const x = (c - (cols - 1) / 2) * gap + (r % 2) * gap * 0.5, y = -r * gap * 0.86;
    m.position.set(x, y, 0); m.rotation.z = (r % 2 ? 1 : -1) * 0.5; parent.add(m);
    list.push({ m, oMat, r, c, x, y, rot: m.rotation.z });
  }
  return list;
}
function skaterBlob() {
  const b = blob({ body: 0xff7a59, limb: 0xe85d42, hat: 'beanie', scarf: 0xffd45e, feet: 0xf4f7ff });
  for (const leg of [b.legL, b.legR]) { const bl = mesh(new THREE.BoxGeometry(0.035, 0.05, 0.5), new THREE.MeshPhysicalMaterial({ color: 0xc9d3e0, metalness: 1, roughness: 0.18 })); bl.position.set(0, -0.44, 0.06); leg.add(bl); }
  return b;
}
function chalkboard() {
  const root = new THREE.Group(), w = 3.4, h = 2.1;
  const frame = mesh(new THREE.ExtrudeGeometry(roundRectShape(w, h, 0.25), { depth: 0.12, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 8, curveSegments: 24 }), clayMat(0xd08f5f, { sheenColor: 0xffd9b8 }));
  root.add(frame);
  const face = canvasPanel(w - 0.3, h - 0.3, 1024, null, { rough: 0.95 }); face.position.z = 0.215; root.add(face);
  for (const s of [-1, 1]) { const l = capsule(0.08, 1.3, clayMat(0xb87a4f), root); l.position.set(s * 1.3, -1.3, -0.1); l.rotation.z = s * 0.08; }
  return { root, ct: face.userData.ct };
}
function kettlebell() {
  const g = new THREE.Group(), m = clayMat(0x3a3f5c, { rough: 0.4, clearcoat: 0.4, sheenColor: 0x9aa6ff });
  const b = ball(0.62, m, 0, 0.6, 0, g); b.scale.y = 0.57;
  const handle = mesh(new THREE.TorusGeometry(0.38, 0.11, 20, 48, Math.PI * 1.2), m); handle.position.y = 1.08; handle.rotation.z = -Math.PI * 0.1; g.add(handle);
  const ct = canvasTex(512, 256, (c) => textCanvas(c, '70KG', 256, 136, 120, '#ffd45e'));
  const lab = new THREE.Mesh(new THREE.SphereGeometry(0.625, 32, 16, Math.PI / 2 - 0.75, 1.5, Math.PI / 2 - 0.42, 0.84), new THREE.MeshStandardMaterial({ map: ct.tex, transparent: true, roughness: 0.5 }));
  lab.scale.y = 0.92; lab.position.y = 0.6; g.add(lab);
  return g;
}

CYKIT.wipe = '#26306b';
CYKIT.hook = { lines: ['WHY IS ICE', 'SLIPPERY?'], until: "That's-0.15", cols: ['#ffffff', SUN] };

CYKIT.build = (CY) => {
  // ---- rink
  const R = CY.world('rink');
  R.add(island(6.6, { top: 0xeaf1fc, side: 0xd9e4f6, sheen: 0xdfe9ff }));
  const ice = mesh(roundDisc(4.6, 0.3, 0.15), glossMat(0x6fc0f0), false); ice.position.y = 0.12; R.add(ice); ICE.ice = ice;
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU + hash(i) * 0.2, r = 5.1 + hash(i + 40) * 0.9, s = 0.35 + hash(i + 80) * 0.35;
    const m = ball(1, clayMat(0xf7faff, { rough: 0.9, sheen: 1, sheenColor: 0xd8e6ff }), Math.cos(a) * r, 0.2, Math.sin(a) * r, R); m.scale.set(s * 1.3, s * 0.7, s);
  }
  for (const [x, z, s] of [[-4.6, -2.6, 1.15], [-3.1, -4.4, 0.9], [4.3, -3.2, 1.05], [5.2, -0.6, 0.8], [-5.3, 0.6, 0.75]]) R.add(pine(x, z, s));
  ICE.sk = skaterBlob(); R.add(ICE.sk.root);
  ICE.puddle = mesh(new THREE.CircleGeometry(1, 64), glossMat(0x3f97e6, { opacity: 0.85 }), false); ICE.puddle.rotation.x = -Math.PI / 2; ICE.puddle.position.y = 0.425; R.add(ICE.puddle);
  ICE.drops = sparkleSet(R, 8, 0x6ab8f5, 0.07);
  ICE.board = chalkboard(); R.add(ICE.board.root);
  ICE.bell = kettlebell(); R.add(ICE.bell);
  ICE.ring = ringMesh(R);
  ICE.birdies = sparkleSet(R, 3, 0xffd45e, 0.09);
  // ---- lab: computer rebuilding ice
  const L = CY.world('lab');
  L.add(island(6, { top: 0xdcd3f7, side: 0xb3a2d8 }));
  const pc = new THREE.Group(); pc.position.set(-1.0, 0.2, -0.5); pc.rotation.y = 0.15; L.add(pc);
  const mon = roundBox(2.9, 2.0, 0.45, 0.2, clayMat(0xf4f1ea, { rough: 0.5 })); mon.position.y = 2.1; pc.add(mon);
  const stand = capsule(0.14, 0.7, clayMat(0xd8d2c4), pc); stand.position.y = 0.75;
  const foot = roundBox(1.2, 0.18, 0.7, 0.08, clayMat(0xd8d2c4)); foot.position.y = 0.1; pc.add(foot);
  ICE.screen = canvasPanel(2.5, 1.6, 640, null, { glow: 0.35 }); ICE.screen.position.set(0, 2.1, 0.235); pc.add(ICE.screen);
  ICE.build = [];
  const blk = new THREE.Group(); blk.position.set(1.5, 0.45, 0.9); blk.rotation.y = -0.4; L.add(blk);
  for (let y = 0; y < 4; y++) for (let z = 0; z < 3; z++) for (let x = 0; x < 4; x++) {
    const m = waterMol(0.32); m.position.set((x - 1.5) * 0.62 + (y % 2) * 0.2, y * 0.56 + 0.2, (z - 1) * 0.62); m.rotation.set(hash(x + y * 7) * 2, hash(z + x * 3) * 3, 0); blk.add(m);
    ICE.build.push({ m, k: hash(x * 13 + y * 7 + z * 3 + 1) * 0.25 + (y * 12 + z * 4 + x) / 48 });
  }
  L.add(roundTree(-4.2, -2.8, 0.9, 0x8fd3a8)); L.add(roundTree(4.4, -2.4, 0.75, 0x8fd3a8));
  // ---- mol: one big molecule, then a shoe sole
  const M = CY.world('mol');
  M.add(island(5, { top: 0xcfeafe, side: 0x9cc8ec }));
  ICE.big = waterMol(1.5); ICE.big.position.set(0, 2.3, 0); M.add(ICE.big);
  ICE.sole1 = sole(3.4); M.add(ICE.sole1);
  // ---- lattice: the sole tugs the top rows into a wobbly film
  const LT = CY.world('lattice');
  LT.add(island(6.2, { top: 0xcfeafe, side: 0x9cc8ec }));
  const wall = new THREE.Group(); wall.position.set(0, 3.25, 0); LT.add(wall);
  ICE.wall = molWall(wall, 4, 7, 0.95, 0.62);
  ICE.film = mesh(new THREE.BoxGeometry(6.6, 0.5, 1.2, 64, 1, 1), glossMat(0x8fd6ff, { opacity: 0.55 }), false); ICE.film.position.set(0, 3.6, 0); LT.add(ICE.film);
  ICE.sole2 = sole(5.4); LT.add(ICE.sole2);
  ICE.ring2 = ringMesh(LT);
  // ---- cold: thermometer near absolute zero
  const C = CY.world('cold');
  C.add(island(5, { top: 0xe9f3ff, side: 0xa9c4e8, sheen: 0xdfe9ff }));
  const th = new THREE.Group(); th.position.set(-0.6, 0.3, 0); C.add(th);
  const glass = capsule(0.42, 3.6, glossMat(0xe8f6ff, { opacity: 0.35 }), th); glass.position.y = 2.5; glass.castShadow = false;
  ball(0.62, clayMat(0xff4d5e, { clearcoat: 0.6 }), 0, 0.55, 0, th);
  ICE.merc = capsule(0.2, 1, clayMat(0xff4d5e, { clearcoat: 0.6 }), th);
  for (let i = 0; i < 7; i++) { const tk = roundBox(0.3, 0.06, 0.06, 0.02, clayMat(0x26306b)); tk.position.set(0.55, 1.2 + i * 0.5, 0); th.add(tk); }
  const cube = new THREE.Group(); cube.position.set(1.9, 0.5, 0.4); C.add(cube); ICE.coldMols = [];
  for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { const m = waterMol(0.32); m.position.set((x - 1) * 0.6, y * 0.55, 0); cube.add(m); ICE.coldMols.push({ m, y, x }); }
  ICE.snow = sparkleSet(C, 40, 0xffffff, 0.05);
  for (const [x, z, s] of [[-3.4, -2.2, 0.9], [3.2, -2.6, 0.8]]) C.add(pine(x, z, s));
};

// ---------------------------------------------------------------- shared animation

function poseSkater(t, x, z, ry, a = {}) {
  const S = ICE.sk; S.root.position.set(x, 0.27 + (a.dy ?? 0), z); S.root.rotation.y = ry;
  poseBlob(S, t, a);
}
const drawBoard = (t, steps, crossAt, titleAt) => ICE.board.ct.redraw((g, w, h) => {
  g.fillStyle = '#2f5d50'; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,0.04)'; for (let i = 0; i < 40; i++) g.fillRect(hash(i) * w, hash(i + 5) * h, 120 * hash(i + 9), 6);
  const ta = prog(t, titleAt, titleAt + 0.3);
  g.save(); g.globalAlpha = ta; textCanvas(g, 'THE TEXTBOOK SAYS', w / 2, 110, 64, '#f3f0e6'); g.restore();
  steps.forEach(([lab, t0], i) => {
    const k = prog(t, t0 - 0.1, t0 + 0.2, ease.out); if (k <= 0) return;
    const x = 190 + i * 322;
    g.save(); g.beginPath(); g.rect(x - 175, 220, 350 * k, 300); g.clip();
    textCanvas(g, lab, x, 340, 64, ['#ffd2c4', '#bfe6ff', '#ffe9a8'][i]); g.restore();
    if (i < 2 && t > steps[i + 1][1] - 0.2) { const ka = prog(t, steps[i + 1][1] - 0.2, steps[i + 1][1] - 0.05); g.strokeStyle = '#f3f0e6'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + 125, 440); g.lineTo(x + 125 + 70 * ka, 440); g.stroke(); }
  });
  const xk = prog(t, crossAt, crossAt + 0.25, ease.out);
  if (xk > 0) { g.strokeStyle = '#ff4d5e'; g.lineWidth = 34; g.lineCap = 'round'; g.beginPath(); g.moveTo(150, 140); g.lineTo(150 + 720 * xk, 140 + 340 * xk); g.stroke();
    if (xk > 0.5) { const k2 = (xk - 0.5) * 2; g.beginPath(); g.moveTo(870, 140); g.lineTo(870 - 720 * k2, 140 + 340 * k2); g.stroke(); } }
});

// ---------------------------------------------------------------- scenes

const T = (s) => cue(s);
CYKIT.scenes.hook = {
  sfx(sc, S) { S('glideS', 0.05); S('wobble', T('slippery') - 0.05); S('slip', T('slippery')); S('drip', T('melts') - 0.05); S('pin', T('melts') + 0.1); S('stamp', 0.1); },
  frame(sc, t) {
    const tm = T('melts'), k = ease.out(clamp(t / (tm - 0.05))), x = mix(-3.6, 0, k), z = mix(0.3, 0.9, k), sp = 1 - k;
    const wob = wobble(t, T('slippery'), 3, 2.2);
    poseSkater(t, x, z, mix(1.2, 0.35, prog(t, tm, tm + 0.5, ease.inOut)), { walk: clamp(sp * 1.4), speed: 8, tilt: wob * 0.35, flail: Math.abs(wob), armsUp: 0.3 * Math.abs(wob), mood: t > T('slippery') ? 'o' : 'smile', look: [0.5, 0] });
    const pk = spring(t, tm - 0.05, 1.2, 0.75); ICE.puddle.visible = pk > 0.001; ICE.puddle.scale.set(1.1 * pk, 0.85 * pk, 1); ICE.puddle.position.set(0, 0.425, 0.9);
    burstParts(ICE.drops, t, tm - 0.02, [0, 0.5, 0.9], { speed: 1.6, up: 3.2, life: 0.75 });
    ICE.board.root.visible = false; ICE.bell.visible = false; ICE.ring.visible = false; ICE.birdies.forEach((b) => (b.visible = false));
    const look = [x * 0.6, 1.0, 0.6], ang = mix(0.75, 0.15, ease.inOut(clamp(t / 2.6)));
    return { world: 'rink', cam: { pos: orbit(look, ang, mix(6.8, 9.2, ease.inOut(clamp(t / 2.6))), mix(2.6, 3.8, ease.inOut(clamp(t / 2.6)))), look, fov: 40 }, bg: ['#8fc6f2', '#ffe1d2'] };
  },
  ui(ctx, sc, t) { pinTag(ctx, t, [0.2, 0.5, 0.9], 'MELTING?', T('melts') + 0.1, sc.T.end, { dy: 60, bg: SUN }); },
  review: (sc) => [0.3, 1.0, 2.0],
};

CYKIT.scenes.myth = {
  sfx(sc, S) {
    S('riser', T('weight') - 0.3); S('descend', T('weight') - 0.1); S('thud', T('squeezes')); S('press', T('squeezes') + 0.05);
    S('pin', T('squeezes') + 0.05); S('pin', T('melts#2')); S('swish', T('slide') - 0.05); S('buzz', T('never')); S('blip', T('heavy')); S('stamp', T('heavy') + 0.05);
  },
  frame(sc, t, lt) {
    const tB = sc.T.at, land = T('squeezes'), tsl = T('slide'), tn = T('never'), th = T('heavy');
    const slideK = ease.inOut(prog(t, tsl - 0.05, tsl + 0.7)), hop = t > land ? Math.max(0, Math.sin(clamp((t - land) / 0.45) * Math.PI)) * 0.5 : 0;
    const sq = t > land ? -0.14 * Math.exp(-(t - land) * 6) * Math.cos((t - land) * 22) : 0;
    poseSkater(t, mix(-1.0, -1.9, slideK), 1.2, 0.5, { squash: sq, dy: hop, armsUp: t > tsl ? 0.5 : hop * 0.6, walk: slideK > 0 && slideK < 1 ? 0.6 : 0,
      mood: t > tn ? 'sad' : t > land ? 'o' : 'smile', point: t > tB + 0.4 && t < T('weight') - 0.2 ? 'R' : null, look: [0.6, 0.3] });
    ICE.puddle.visible = true; ICE.puddle.scale.set(1.1, 0.85, 1); ICE.puddle.position.set(0, 0.425, 0.9); ICE.drops.forEach((d) => (d.visible = false));
    const kb = spring(t, tB - 0.05, 1.6, 0.45); ICE.board.root.visible = true; ICE.board.root.position.set(0.7, mix(-2.4, 2.0, kb), -1.6); ICE.board.root.rotation.set(0, -0.08, (1 - kb) * 0.4);
    ICE.board.root.scale.setScalar(1.05 * clamp(kb * 1.2, 0, 1.06));
    drawBoard(t, [['PRESSURE', land], ['MELT', T('melts#2')], ['SLIDE', tsl]], tn, T('taught') - 0.2);
    const tw = T('weight') - 0.15, fall = prog(t, tw, land, ease.in), bh = t > land ? spring(t, land, 3.4, 0.28) : 0;
    ICE.bell.visible = t > tw; const shrink = 1 - 0.78 * spring(t, th, 2.6, 0.45);
    ICE.bell.position.set(1.2, mix(7, 0.26, fall), 1.6); const bs = t > land ? 0.28 * (1 - bh) : 0;
    ICE.bell.scale.set(0.75 * shrink * (1 + bs * 0.7), 0.75 * shrink * (1 - bs), 0.75 * shrink * (1 + bs * 0.7));
    ICE.ice.scale.y = 1 - (t > land ? 0.25 * Math.exp(-(t - land) * 5) * Math.abs(Math.cos((t - land) * 18)) : 0);
    ringAt(ICE.ring, t, land, [1.2, 0.43, 1.6]);
    const push = ease.inOut(prog(t, tn - 0.3, tn + 0.5)), look = [mix(0.1, 0, push), mix(1.6, 1.4, push), mix(0, 0.4, push)];
    return { world: 'rink', cam: { pos: orbit(look, mix(0.08, 0.16, push), mix(14, 12.2, push), mix(4.2, 3.6, push)), look, fov: 40 }, bg: ['#8fc6f2', '#ffe1d2'], shake: t > land ? Math.exp(-(t - land) * 7) * 0.12 : 0 };
  },
  ui(ctx, sc, t) {
    pinTag(ctx, t, [1.2, 1.6, 1.6], 'YOUR WEIGHT', T('weight'), T('never'), { bg: SUN });
    stamp(ctx, t, 'NOT HEAVY ENOUGH', 540, 1230, T('heavy'), sc.T.end, { size: 70 });
  },
  review: (sc) => [T('taught'), T('squeezes') + 0.3, T('slide') + 0.4, T('never') + 0.4, T('heavy') + 0.4],
};

CYKIT.scenes.sim = {
  sfx(sc, S) { S('computer', T('computer') - 0.2); S('pin', T('physicists')); S('blip', T('rebuilt')); S('blip', T('rebuilt') + 0.5); S('stamp', T('2025')); for (let i = 0; i < 6; i++) S('blip', lerp(T('molecule') - 0.2, T('molecule#2') + 0.3, i / 5)); },
  frame(sc, t, lt) {
    const t0 = T('rebuilt'), t1 = T('molecule#2') + 0.5;
    let done = 0;
    ICE.build.forEach((b) => { const tb = lerp(t0, t1, b.k); const s = popIn(t, tb, 3, 0.5); b.m.visible = s > 0.001; b.m.scale.setScalar(0.32 * s); if (t > tb) done++; });
    const pct = done / ICE.build.length;
    ICE.screen.userData.ct.redraw((g, w, h) => {
      g.fillStyle = '#1c2357'; g.fillRect(0, 0, w, h);
      textCanvas(g, 'ICE SIMULATION', w / 2, 70, 44, '#8fd6ff');
      g.fillStyle = 'rgba(143,214,255,0.25)'; g.fillRect(60, 300, w - 120, 46); g.fillStyle = '#8fd6ff'; g.fillRect(60, 300, (w - 120) * pct, 46);
      textCanvas(g, `${Math.round(pct * 100)}%`, w / 2, 400, 40, '#ffffff');
      for (let i = 0; i < 18; i++) { const on = i / 18 < pct; g.fillStyle = on ? '#ff6b6b' : 'rgba(255,255,255,0.12)'; g.beginPath(); g.arc(110 + (i % 9) * 52, 160 + Math.floor(i / 9) * 60, 18, 0, TAU); g.fill(); }
    });
    const look = [0, 1.4, 0];
    return { world: 'lab', cam: { pos: orbit(look, mix(-0.25, 0.2, ease.inOut(clamp(lt / 5.5))), mix(13.5, 12, ease.inOut(clamp(lt / 5.5))), 3.8), look, fov: 40 }, bg: ['#b9a9f0', '#ffe1ec'] };
  },
  ui(ctx, sc, t) { bigText(ctx, t, '2025', 540, 330, T('2025'), sc.T.end, { size: 170 }); pinTag(ctx, t, [-1.0, 3.5, -0.4], 'PHYSICISTS', T('physicists'), sc.T.end, { bg: '#ffffff' }); },
  review: (sc) => [T('2025') + 0.4, T('molecule#2')],
};

function badge(ctx, t, p, sym, col, t0, t1) {
  const k = popIn(t, t0, 2.8, 0.45) * (1 - prog(t, t1 - 0.15, t1)); if (k <= 0.001) return;
  const [x, y] = pin(p);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.fillStyle = 'rgba(30,30,80,0.25)'; ctx.beginPath(); ctx.arc(5, 10, 62, 0, TAU); ctx.fill();
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, 62, 0, TAU); ctx.fill(); ctx.lineWidth = 10; ctx.strokeStyle = '#fff'; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = "400 96px 'Archivo Black'"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(sym, 0, 4);
  ctx.restore();
}
CYKIT.scenes.poles = {
  sfx(sc, S) { S('pin', T('plus') - 0.05); S('pin', T('minus') - 0.05); S('whooshDown', T('bottom') - 0.3); S('blip', T('shoe') + 0.1); S('blip', T('shoe') + 0.3); },
  frame(sc, t, lt) {
    const ts = T('bottom') - 0.2, down = spring(t, ts, 1.6, 0.7);
    ICE.big.rotation.set(0, Math.sin(lt * 0.9) * 0.3, Math.PI / 2); ICE.big.position.y = 2.4 + Math.sin(lt * 2) * 0.06;
    ICE.sole1.position.set(0, mix(11, 5.6, down), 0); ICE.sole1.visible = t > ts - 0.1;
    const look = [0, mix(2.4, 3.7, down), 0];
    return { world: 'mol', cam: { pos: orbit(look, 0.12, mix(8.4, 11.5, down), mix(3, 4.2, down)), look, fov: 40 }, bg: ['#9fd3ff', '#f1f7ff'] };
  },
  ui(ctx, sc, t) {
    const big = ICE.big, P = (x, y) => big.localToWorld(v3(x, y, 0.4));
    badge(ctx, t, P(0.56, -0.62), '+', '#ff9f1c', T('plus'), sc.T.end);
    badge(ctx, t, P(0, 0.62), '−', '#3b82f6', T('minus'), sc.T.end);
    if (ICE.sole1.visible) { const s = ICE.sole1.position; badge(ctx, t, [s.x - 1.1, s.y - 0.2, 0.9], '+', '#ff9f1c', T('shoe'), sc.T.end); badge(ctx, t, [s.x + 1.1, s.y - 0.2, 0.9], '−', '#3b82f6', T('shoe') + 0.2, sc.T.end); }
  },
  review: (sc) => [T('plus') + 0.3, T('minus') + 0.3, T('shoe') + 0.5],
};

CYKIT.scenes.touch = {
  sfx(sc, S) { S('descend', sc.T.at + 0.1); S('contact', T('touch')); S('scrape', T('tugs')); S('pin', T('line') - 0.1); S('wobble', T('crumbles')); S('drip', T('wet')); S('stamp', T('No melting')); },
  frame(sc, t, lt) {
    const tt = T('touch'), tg = T('tugs'), tc = T('crumbles'), wet = T('wet');
    const down = ease.inOut(prog(t, sc.T.at, tt));
    ICE.sole2.position.set(0, mix(7.6, 4.15, down), 0);
    const tug = ease.inOut(prog(t, tg, T('line') + 0.2)), crum = ease.out(prog(t, tc, tc + 0.8));
    ICE.wall.forEach((m) => {
      const top = m.r === 0 ? 1 : m.r === 1 ? 0.55 : m.r === 2 ? 0.15 : 0;
      const n = (s) => noise1(t * 1.6 + m.c * 3.1 + m.r * 7.7, s);
      m.m.position.set(m.x + n(1) * 0.25 * crum * top, m.y + tug * top * 0.22 + n(2) * 0.3 * crum * top, n(3) * 0.4 * crum * top);
      m.m.rotation.z = m.rot + tug * top * (m.c % 2 ? 1.6 : -1.4) + n(4) * 1.5 * crum * top;
      m.oMat.color.set(O_COL).lerp(new THREE.Color(0x5ab7f2), crum * top);
    });
    const fk = ease.out(prog(t, wet - 0.2, wet + 0.5));
    ICE.film.visible = fk > 0.01; ICE.film.scale.set(1, fk, 1); ICE.film.position.y = 3.55 + Math.sin(t * 5) * 0.03;
    const pa = ICE.film.geometry.attributes.position; if (!ICE.film.userData.base) ICE.film.userData.base = Float32Array.from(pa.array);
    const base = ICE.film.userData.base; for (let i = 0; i < pa.count; i++) { const x = base[i * 3]; pa.array[i * 3 + 1] = base[i * 3 + 1] + (base[i * 3 + 1] > 0 ? Math.sin(x * 3 + t * 6) * 0.08 : 0); } pa.needsUpdate = true;
    ringAt(ICE.ring2, t, tt, [0, 3.95, 0], { r1: 3 });
    const look = [0, 2.6, 0], push = ease.inOut(prog(t, tc - 0.3, tc + 1.2));
    return { world: 'lattice', cam: { pos: orbit(look, mix(0.16, -0.08, push), mix(17.5, 15.5, push), mix(4.4, 3.8, push)), look, fov: 40 }, bg: ['#9fd3ff', '#f1f7ff'], shake: t > tt ? Math.exp(-(t - tt) * 8) * 0.1 : 0 };
  },
  ui(ctx, sc, t) {
    pinTag(ctx, t, [2.9, 4.9, 0.8], 'TUG!', T('tugs'), T('crumbles'), { bg: '#ff9f1c', fg: '#fff' });
    pinTag(ctx, t, [0, 2.2, 1.2], 'WET, WOBBLY FILM', T('wet'), sc.T.end, { bg: '#ffffff' });
    stamp(ctx, t, 'NO MELTING NEEDED', 540, 1260, T('No melting'), sc.T.end, { size: 68, col: '#2b8a3e' });
  },
  review: (sc) => [T('touch') + 0.2, T('tugs') + 0.6, T('crumbles') + 0.8, T('No melting') + 0.3],
};

CYKIT.scenes.cold = {
  sfx(sc, S) { S('freeze', sc.T.at + 0.05); S('descend', T('near')); S('wobble', T('zero') + 0.2); },
  frame(sc, t, lt) {
    const k = ease.inOut(prog(t, sc.T.at + 0.1, T('zero') + 0.3));
    ICE.merc.scale.set(1, mix(3.1, 0.15, k), 1); ICE.merc.position.y = 0.6 + ICE.merc.scale.y * 0.5 + 0.2;
    ICE.coldMols.forEach((m) => { const top = m.y === 2 ? 1 : 0; const n = (s) => noise1(t * 1.8 + m.x * 3 + s, s); m.m.position.set((m.x - 1) * 0.6 + n(1) * 0.12 * top, m.y * 0.55 + n(2) * 0.15 * top, n(3) * 0.1 * top); m.m.rotation.z = n(4) * top * 1.2; });
    ICE.snow.forEach((s, i) => { s.visible = true; const u = ((lt * 0.35 + hash(i)) % 1); s.position.set((hash(i + 3) - 0.5) * 9, 6 - u * 6, (hash(i + 9) - 0.5) * 6); s.scale.setScalar(0.05 + hash(i + 2) * 0.04); });
    const look = [0.6, 1.8, 0];
    return { world: 'cold', cam: { pos: orbit(look, mix(-0.2, 0.15, ease.inOut(clamp(lt / 2.6))), 13, 3.4), look, fov: 40 }, bg: ['#1d2a6b', '#7fa7e8'], hemi: [0xbfd4ff, 0x6b7fc0], exposure: 0.95 };
  },
  ui(ctx, sc, t) {
    const k = ease.inOut(prog(t, sc.T.at + 0.1, T('zero') + 0.3));
    bigText(ctx, t, `${Math.round(-273 * k).toString().replace('-', '−')}°C`, 540, 330, sc.T.at + 0.05, sc.T.end, { size: 170, col: '#bfe6ff' });
    pinTag(ctx, t, [1.9, 2.3, 0.4], 'STILL CRUMBLES', T('zero'), sc.T.end, { bg: SUN });
  },
};

CYKIT.scenes.end = {
  sfx(sc, S) { S('glideS', sc.T.at); S('slip', T('falls') - 0.1); S('thud', T('falls') + 0.25); S('birdies', T('falls') + 0.35); S('stamp', T('falls')); },
  frame(sc, t, lt) {
    const tf = T('falls') - 0.1, k = ease.out(clamp((t - sc.T.at) / (tf - sc.T.at))), x = mix(-3.6, 0.2, k), f = ease.out(prog(t, tf, tf + 0.35)), land = tf + 0.35;
    const bounce = t > land ? Math.abs(Math.sin((t - land) * 14)) * Math.exp(-(t - land) * 6) * 0.25 : 0;
    poseSkater(t, x + f * 0.9, 0.9, mix(1.2, 0.5, k), { walk: (1 - k) * 0.9 * (1 - f), lean: -1.25 * f, dy: -0.3 * f + bounce + Math.sin(f * Math.PI) * 0.5, armsUp: f * 0.8, flail: f > 0 && f < 1 ? 1 : 0, mood: f > 0 ? 'o' : 'smile', look: [0.4, 0.5 * f] });
    if (f > 0) { ICE.sk.legL.rotation.x = -1.3 * f; ICE.sk.legR.rotation.x = -1.1 * f; }
    ICE.puddle.visible = false; ICE.board.root.visible = false; ICE.bell.visible = false; ICE.drops.forEach((d) => (d.visible = false)); ICE.ring.visible = false;
    ICE.birdies.forEach((b, i) => { b.visible = t > land; const a = (t - land) * 5 + (i * TAU) / 3; b.position.set(x + 0.9 + 0.8 + Math.cos(a) * 0.55, 1.15, 0.9 + Math.sin(a) * 0.4); });
    const look = [x * 0.6 + f * 0.6, 0.9, 0.8];
    return { world: 'rink', cam: { pos: orbit(look, mix(0.6, 0.25, ease.inOut(clamp(lt / 2.2))), mix(8, 7.2, ease.inOut(clamp(lt / 2.2))), 2.8), look, fov: 40 }, bg: ['#8fc6f2', '#ffe1d2'], shake: t > land ? Math.exp(-(t - land) * 7) * 0.12 : 0 };
  },
  ui(ctx, sc, t) { headline(ctx, t, ['IT FALLS', 'APART.'], T('falls'), 1e9, { cols: ['#ffffff', SUN] }); },
  review: (sc) => [sc.T.at + 0.8, T('falls') + 0.6, END_HIT + 0.5],
};
