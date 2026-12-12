// Clay kit: "You Did Remember Being a Baby" (shorts/baby-memory).
// Worlds: nursery (crib, baby, grown-up, polaroid memories, cake), brain (hippocampus + OFF switch), lab (scanner + monitor),
// vault (locked memory vault, the lost key), door (brain island with a small glowing door).
'use strict';

const BB = {};
const SKIN = 0xffd2b8;
const T = (s) => cue(s);

// lumpy clay brain: displaced ellipsoid with a midline groove
function brainMesh(s = 1, col = 0xff9fb8) {
  const g = new THREE.SphereGeometry(1, 96, 64), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    let d = 0.05 * Math.sin(11 * v.x + 4 * Math.sin(7 * v.y)) + 0.04 * Math.sin(10 * v.z + 5 * v.y) + 0.03 * Math.sin(13 * v.y + 3 * v.x);
    d -= 0.12 * Math.exp(-Math.pow(v.x / 0.06, 2)) * Math.max(0, v.y + 0.2);
    v.multiplyScalar(1 + d); v.set(v.x * 1.25, v.y * 0.95, v.z * 1.05); p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  const m = mesh(g, clayMat(col, { sheenColor: 0xffd6e2, rough: 0.55 })); m.scale.setScalar(s);
  return m;
}
function hippo(s = 1) {
  const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24, a = u * Math.PI * 1.6; pts.push(v3(Math.cos(a) * (0.5 - u * 0.25), -u * 0.5, Math.sin(a) * 0.3)); }
  const m = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.11, 16), clayMat(0xffa94d, { emissive: 0xffa94d, glow: 0 }));
  m.scale.setScalar(s); return m;
}
const ICONS = {
  duck(g, w, h) { g.fillStyle = '#bfe6ff'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd43b'; g.beginPath(); g.ellipse(w * 0.48, h * 0.62, w * 0.28, h * 0.2, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(w * 0.66, h * 0.38, w * 0.14, 0, TAU); g.fill(); g.fillStyle = '#ff922b'; g.beginPath(); g.ellipse(w * 0.82, h * 0.41, w * 0.08, h * 0.04, 0, 0, TAU); g.fill(); g.fillStyle = '#222'; g.beginPath(); g.arc(w * 0.69, h * 0.34, w * 0.025, 0, TAU); g.fill(); },
  ball(g, w, h) { g.fillStyle = '#d3f9d8'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff6b6b'; g.beginPath(); g.arc(w / 2, h / 2, w * 0.3, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.fillRect(w * 0.2, h * 0.46, w * 0.6, h * 0.08); },
  mum(g, w, h) { g.fillStyle = '#ffe3ec'; g.fillRect(0, 0, w, h); g.fillStyle = '#8a5a3b'; g.beginPath(); g.arc(w / 2, h * 0.5, w * 0.3, 0, TAU); g.fill(); g.fillStyle = '#ffd2b8'; g.beginPath(); g.arc(w / 2, h * 0.55, w * 0.22, 0, TAU); g.fill(); g.fillStyle = '#222'; [0.42, 0.58].forEach((x) => { g.beginPath(); g.arc(w * x, h * 0.52, w * 0.02, 0, TAU); g.fill(); }); g.strokeStyle = '#c0392b'; g.lineWidth = w * 0.02; g.beginPath(); g.arc(w / 2, h * 0.6, w * 0.07, 0.2, Math.PI - 0.2); g.stroke(); },
  dog(g, w, h) { g.fillStyle = '#fff3bf'; g.fillRect(0, 0, w, h); g.fillStyle = '#c08552'; g.beginPath(); g.arc(w / 2, h * 0.55, w * 0.25, 0, TAU); g.fill(); g.fillStyle = '#8a5a3b'; [0.28, 0.72].forEach((x) => { g.beginPath(); g.ellipse(w * x, h * 0.5, w * 0.08, h * 0.16, 0, 0, TAU); g.fill(); }); g.fillStyle = '#222'; g.beginPath(); g.arc(w / 2, h * 0.62, w * 0.04, 0, TAU); g.fill(); },
  sun(g, w, h) { g.fillStyle = '#d0ebff'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd43b'; g.beginPath(); g.arc(w / 2, h / 2, w * 0.2, 0, TAU); g.fill(); g.strokeStyle = '#ffd43b'; g.lineWidth = w * 0.03; for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * w * 0.27, h / 2 + Math.sin(a) * w * 0.27); g.lineTo(w / 2 + Math.cos(a) * w * 0.36, h / 2 + Math.sin(a) * w * 0.36); g.stroke(); } },
  cake(g, w, h) { g.fillStyle = '#ffe3ec'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff8fab'; g.fillRect(w * 0.25, h * 0.5, w * 0.5, h * 0.28); g.fillStyle = '#fff'; g.fillRect(w * 0.25, h * 0.48, w * 0.5, h * 0.06); g.fillStyle = '#74c0fc'; g.fillRect(w * 0.48, h * 0.3, w * 0.04, h * 0.18); g.fillStyle = '#ffa94d'; g.beginPath(); g.ellipse(w / 2, h * 0.26, w * 0.03, h * 0.05, 0, 0, TAU); g.fill(); },
};
function polaroid(icon) {
  const g = new THREE.Group();
  const fr = roundBox(0.9, 1.05, 0.06, 0.03, clayMat(0xffffff, { rough: 0.5 })); g.add(fr);
  const ph = canvasPanel(0.76, 0.7, 256, ICONS[icon]); ph.position.set(0, 0.1, 0.035); g.add(ph);
  return g;
}
function crib() {
  const g = new THREE.Group(), wood = clayMat(0xfff4e6, { rough: 0.5 }), bar = clayMat(0xffc9d6);
  const base = roundBox(2.6, 0.35, 1.5, 0.12, wood); base.position.y = 0.55; g.add(base);
  const mat = roundBox(2.4, 0.2, 1.3, 0.09, clayMat(0xbde0fe)); mat.position.y = 0.8; g.add(mat);
  for (const [x, z] of [[-1.25, -0.7], [1.25, -0.7], [-1.25, 0.7], [1.25, 0.7]]) { const p = capsule(0.09, 1.3, wood, g); p.position.set(x, 0.85, z); }
  for (const z of [-0.7, 0.7]) { const r = capsule(0.07, 2.4, wood, g); r.rotation.z = Math.PI / 2; r.position.set(0, 1.45, z); for (let i = 0; i < 7; i++) { const b = capsule(0.04, 0.5, bar, g); b.position.set(-0.9 + i * 0.3, 1.15, z); } }
  return g;
}
function babyBlob() {
  const b = blob({ body: SKIN, limb: SKIN, hand: SKIN, legCol: SKIN, feet: 0xffc2a8, belly: 0xffffff, tuft: 0x8a5a3b, scale: 0.72, sheen: 0xffe6d8 });
  const pac = new THREE.Group(); pac.position.set(0, 1.1, 0.47); b.body.add(pac);
  ball(0.1, clayMat(0x74c0fc), 0, 0, 0, pac).scale.set(0.12, 0.08, 0.04); const r = mesh(new THREE.TorusGeometry(0.06, 0.018, 10, 32), clayMat(0x74c0fc)); r.position.z = 0.05; pac.add(r);
  b.pac = pac; return b;
}
function adultBlob(o = {}) { return blob({ body: o.body ?? 0x5c7cfa, limb: o.limb ?? 0x4c6ef5, hand: SKIN, tuft: 0x5a3b2b, glasses: o.glasses, hat: o.hat, hatCol: o.hatCol, legCol: 0x343a6b, sheen: 0xc5d0ff }); }
function key() {
  const g = new THREE.Group(), m = glossMat(0xffc531, { rough: 0.25, metal: 0.4 });
  const bow = mesh(new THREE.TorusGeometry(0.35, 0.11, 16, 48), m); g.add(bow);
  const sh = capsule(0.08, 1.3, m, g); sh.rotation.z = Math.PI / 2; sh.position.x = 1.0;
  for (const [x, h] of [[1.35, 0.3], [1.55, 0.22]]) { const t = roundBox(0.12, h, 0.12, 0.03, m); t.position.set(x, -h / 2 - 0.05, 0); g.add(t); }
  return g;
}

CYKIT.wipe = '#5b3a8c';
CYKIT.hook = { lines: ['YOU DID REMEMBER', 'BEING A BABY'], until: 'For years-0.3', cols: ['#ffffff', SUN], size: 100 };

CYKIT.build = (CY) => {
  // ---- nursery
  const N = CY.world('nursery');
  N.add(island(6.2, { top: 0xffd6e0, side: 0xe9a8b8 }));
  const cr = crib(); cr.position.set(0, 0.2, 0); N.add(cr);
  BB.baby = babyBlob(); N.add(BB.baby.root);
  BB.adult = adultBlob(); N.add(BB.adult.root);
  BB.pols = ['duck', 'mum', 'ball', 'dog', 'sun', 'cake'].map((ic) => { const p = polaroid(ic); N.add(p); return p; });
  const mob = new THREE.Group(); mob.position.set(0, 3.4, 0); N.add(mob); BB.mobile = mob;
  const arm = capsule(0.03, 1.6, clayMat(0xffffff), mob); arm.rotation.z = Math.PI / 2;
  [0xffd43b, 0x74c0fc, 0xff8fab, 0x8ce99a].forEach((c, i) => { const a = (i / 4) * TAU; const s = ball(0.16, clayMat(c), Math.cos(a) * 0.8, -0.5, Math.sin(a) * 0.8, mob); s.castShadow = false; const str = capsule(0.01, 0.4, clayMat(0xffffff), mob); str.position.set(Math.cos(a) * 0.8, -0.25, Math.sin(a) * 0.8); });
  [[-2.4, 1.4, 0xff8fab, 'A'], [-2.9, 0.6, 0x74c0fc, 'B'], [2.6, 1.3, 0x8ce99a, 'C']].forEach(([x, z, c, L]) => {
    const b = roundBox(0.7, 0.7, 0.7, 0.12, clayMat(c)); b.position.set(x, 0.55, z); b.rotation.y = hash(x * 9) * 1.2; N.add(b);
    const lab = canvasPanel(0.5, 0.5, 128, (g, w, h) => textCanvas(g, L, w / 2, h / 2 + 4, 100, '#ffffff')); lab.position.set(0, 0, 0.355); b.add(lab);
  });
  const cake = new THREE.Group(); cake.position.set(1.2, 0.2, 2.0); N.add(cake); BB.cake = cake;
  const ck = roundBox(1.2, 0.6, 1.2, 0.2, clayMat(0xff8fab)); ck.position.y = 0.45; cake.add(ck);
  const ic = roundBox(1.25, 0.15, 1.25, 0.07, clayMat(0xffffff)); ic.position.y = 0.75; cake.add(ic);
  const cd = capsule(0.07, 0.35, clayMat(0x74c0fc), cake); cd.position.y = 1.05; const fl = ball(0.09, clayMat(0xffa94d, { emissive: 0xffa94d, glow: 1.5 }), 0, 1.33, 0, cake); fl.scale.set(0.07, 0.12, 0.07); fl.castShadow = false;
  for (const [x, z, s] of [[-4.5, -2.4, 0.9], [4.4, -2.6, 0.8]]) N.add(roundTree(x, z, s, 0xa9e5bb));
  // ---- brain
  const B = CY.world('brain');
  B.add(island(5.6, { top: 0xe5dbff, side: 0xb197fc }));
  const stand = roundBox(1.8, 0.8, 1.6, 0.2, clayMat(0xffffff)); stand.position.set(0, 0.6, 0); B.add(stand);
  BB.brain = brainMesh(1.35); BB.brain.position.set(0, 2.3, 0); B.add(BB.brain);
  BB.hip = hippo(1.1); BB.hip.position.set(0.1, 2.0, 1.25); B.add(BB.hip);
  const sw = new THREE.Group(); sw.position.set(2.0, 0.2, 1.3); sw.rotation.y = -0.3; B.add(sw); BB.sw = sw;
  const swp = roundBox(1.0, 1.4, 0.2, 0.12, clayMat(0xffffff)); swp.position.y = 1.6; sw.add(swp);
  const swpost = capsule(0.08, 1.0, clayMat(0xd0d0d8), sw); swpost.position.set(0, 0.6, -0.05);
  BB.toggle = new THREE.Group(); BB.toggle.position.set(0, 1.6, 0.12); sw.add(BB.toggle);
  const tg = capsule(0.12, 0.35, clayMat(0xff6b6b), BB.toggle); tg.position.y = 0.2;
  BB.sci = adultBlob({ body: 0xf8f9fa, limb: 0xe9ecef, glasses: true }); B.add(BB.sci.root);
  // ---- lab: brain scanner
  const L = CY.world('lab');
  L.add(island(6, { top: 0xd3f9d8, side: 0x8ce99a }));
  const ring = mesh(new THREE.TorusGeometry(1.5, 0.6, 32, 96), glossMat(0xf8f9fa, { rough: 0.25 })); ring.rotation.y = Math.PI / 2; ring.position.set(-0.6, 1.9, 0); L.add(ring);
  const rb = roundBox(1.4, 0.5, 2.6, 0.2, clayMat(0xdee2e6)); rb.position.set(-0.6, 0.45, 0); L.add(rb);
  BB.scanGlow = mesh(new THREE.TorusGeometry(1.0, 0.06, 12, 64), clayMat(0x74c0fc, { emissive: 0x74c0fc, glow: 1.2 }), false); BB.scanGlow.rotation.y = Math.PI / 2; BB.scanGlow.position.set(-0.2, 1.9, 0); L.add(BB.scanGlow);
  const bed = roundBox(4.2, 0.25, 1.0, 0.1, clayMat(0x74c0fc)); bed.position.set(1.0, 1.1, 0); L.add(bed);
  const bedLeg = roundBox(0.6, 0.9, 0.6, 0.1, clayMat(0xdee2e6)); bedLeg.position.set(2.4, 0.6, 0); L.add(bedLeg);
  BB.lbaby = babyBlob(); L.add(BB.lbaby.root);
  const mon = new THREE.Group(); mon.position.set(1.3, 0.2, -1.8); mon.rotation.y = -0.15; L.add(mon);
  const mb = roundBox(2.6, 1.9, 0.3, 0.15, clayMat(0x343a40)); mb.position.y = 2.6; mon.add(mb);
  const mp = capsule(0.1, 1.3, clayMat(0xadb5bd), mon); mp.position.y = 1.0;
  BB.screen = canvasPanel(2.35, 1.65, 512, null, { glow: 0.4 }); BB.screen.position.set(0, 2.6, 0.16); mon.add(BB.screen);
  BB.labSci = adultBlob({ body: 0xf8f9fa, limb: 0xe9ecef, glasses: true }); L.add(BB.labSci.root);
  // ---- vault
  const V = CY.world('vault');
  V.add(island(5.6, { top: 0x6c5ce7, side: 0x3b2f8f }));
  const wall = roundBox(6.4, 5.2, 0.8, 0.3, clayMat(0x845ef7, { sheenColor: 0xd0bfff })); wall.position.set(0, 2.8, -1.2); V.add(wall);
  const door = mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.4, 96), glossMat(0xb8c2cc, { rough: 0.35, metal: 0.3 })); door.rotation.x = Math.PI / 2; door.position.set(0, 2.8, -0.6); V.add(door);
  BB.wheel = new THREE.Group(); BB.wheel.position.set(0, 2.8, -0.3); V.add(BB.wheel);
  const wm = glossMat(0x868e96, { rough: 0.3, metal: 0.4 }); BB.wheel.add(mesh(new THREE.TorusGeometry(0.7, 0.09, 16, 64), wm));
  for (let i = 0; i < 3; i++) { const sp = capsule(0.06, 1.4, wm, BB.wheel); sp.rotation.z = (i / 3) * Math.PI; }
  BB.vglow = mesh(new THREE.TorusGeometry(1.75, 0.07, 12, 96), clayMat(0xffe066, { emissive: 0xffe066, glow: 2 }), false); BB.vglow.position.set(0, 2.8, -0.55); V.add(BB.vglow);
  BB.key = key(); V.add(BB.key);
  BB.vsparks = sparkleSet(V, 14, 0xffe066, 0.06);
  // ---- door: brain island, small glowing door
  const D = CY.world('door');
  D.add(island(6.4, { top: 0xffb3c6, side: 0xe58aa5 }));
  BB.dome = brainMesh(2.5); BB.dome.position.set(0, 1.2, -1.2); D.add(BB.dome);
  const dg = new THREE.Group(); dg.position.set(0.4, 0.2, 1.42); dg.rotation.y = 0.1; D.add(dg); BB.doorG = dg;
  const fr = roundBox(1.1, 1.7, 0.2, 0.1, clayMat(0xb07b5a)); fr.position.y = 0.85; dg.add(fr);
  BB.glowIn = mesh(new THREE.PlaneGeometry(0.9, 1.5), new THREE.MeshBasicMaterial({ color: 0xffe9a8 }), false); BB.glowIn.position.set(0, 0.85, 0.11); dg.add(BB.glowIn);
  BB.leaf = new THREE.Group(); BB.leaf.position.set(-0.45, 0, 0.13); dg.add(BB.leaf);
  const lf = roundBox(0.9, 1.5, 0.1, 0.06, clayMat(0x8b5e3c)); lf.position.set(0.45, 0.85, 0); BB.leaf.add(lf);
  ball(0.06, glossMat(0xffc531), 0.82, 0.85, 0.07, BB.leaf);
  BB.walker = adultBlob(); D.add(BB.walker.root);
  BB.beam = mesh(new THREE.ConeGeometry(0.7, 2.6, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff3bf, transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide }), false); D.add(BB.beam);
  BB.dsparks = sparkleSet(D, 10, 0xffe066, 0.05);
};

// ---------------------------------------------------------------- helpers

function showNursery(t, o) {
  BB.cake.visible = !!o.cake; BB.adult.root.visible = o.adult !== false;
}
function orbitPolaroids(t, t0, c, o = {}) {
  BB.pols.forEach((p, i) => {
    const k = popIn(t, t0 + i * 0.08, 2.2, 0.55); p.visible = k > 0.001;
    const a = (t - t0) * 0.9 + (i / BB.pols.length) * TAU, r = (o.r ?? 1.7) * Math.min(1, k);
    p.position.set(c[0] + Math.cos(a) * r, c[1] + 0.35 * Math.sin(a * 2 + i) + (o.lift ?? 0), c[2] + Math.sin(a) * r * 0.6);
    p.scale.setScalar(Math.max(0.001, k) * (o.s ?? 0.75)); p.rotation.set(0, -0.2 + Math.sin(a) * 0.1, Math.sin(t * 2 + i) * 0.15);
  });
}

// ---------------------------------------------------------------- scenes

CYKIT.scenes.hook = {
  sfx(sc, S) { S('musicbox', 0.0); S('giggle', 0.5); S('pin', T('remember') + 0.1); S('reveal', T('But baby') - 0.05); S('giggle', T('everything')); S('stamp', 0.12); },
  frame(sc, t) {
    const tb = T('But baby') - 0.05, burst = popIn(t, tb, 2, 0.6);
    BB.baby.root.position.set(0, 0.95, 0); BB.baby.root.rotation.y = mix(0, -0.25, ease.inOut(prog(t, 0, 2)));
    poseBlob(BB.baby, t, { hop: Math.abs(Math.sin(t * 6)) * 0.08, armsUp: 0.4 + 0.25 * Math.sin(t * 6), mood: 'smile', look: [0, 0.4 * burst], seed: 3 });
    BB.baby.pac.visible = true; BB.baby.smile.visible = false;
    BB.adult.root.position.set(-1.5, 0.27, 2.0); BB.adult.root.rotation.y = 0.5;
    poseBlob(BB.adult, t, { tilt: 0.12 * Math.sin(t * 2), point: null, wave: null, mood: t > tb ? 'o' : 'sad', look: [0.6, 0.2], seed: 1 });
    BB.adult.armR.rotation.set(-2.6, 0, 0.3 + Math.sin(t * 12) * 0.12);  // scratches head
    showNursery(t, {}); BB.mobile.rotation.y = t * 0.8;
    orbitPolaroids(t, tb, [0, 2.6, 0], { r: 1.8 });
    const look = [mix(-0.3, 0, burst), mix(1.5, 2.2, burst), 0.3];
    return { world: 'nursery', cam: { pos: orbit(look, mix(0.2, 0.05, ease.inOut(clamp(t / 4))), mix(9.5, 11, ease.inOut(clamp(t / 4))), mix(3.0, 3.8, burst)), look, fov: 40 }, bg: ['#ffc9de', '#fff1d6'] };
  },
  ui(ctx, sc, t) {
    const [x, y] = pin([-1.5, 2.5, 2.0]);
    bubble(ctx, t, x + 110, y - 90, T('remember'), T('But baby') - 0.1, (c, r) => { c.fillStyle = NAVY; c.font = "400 120px 'Archivo Black'"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 0, 8); }, { r: 90 });
    pinTag(ctx, t, [0, 0.9, 1.2], 'REMEMBERING EVERYTHING', T('everything') - 0.1, sc.T.end, { bg: SUN, size: 44, dy: 40 });
  },
  review: () => [0.3, 1.4, 3.0, 4.2],
};

CYKIT.scenes.brain = {
  sfx(sc, S) { S('pin', T('scientists') - 0.05); S('slideIn', T('memory')); S('pin', T('hippocampus')); S('powerdown', T('switched') - 0.05); S('blip', T('yet')); },
  frame(sc, t, lt) {
    const th = T('hippocampus'), off = T('switched') - 0.1;
    BB.brain.rotation.y = Math.sin(lt * 0.6) * 0.3; BB.brain.position.y = 2.3 + Math.sin(lt * 2) * 0.05;
    const hk = popIn(t, th - 0.1, 2.4, 0.5); BB.hip.scale.setScalar(1.1 * (1 + 0.15 * Math.sin(t * 6) * clamp(hk))); BB.hip.rotation.y = lt * 0.8;
    BB.hip.material.emissiveIntensity = t > off ? 0.05 : 0.5 * clamp(hk);
    BB.toggle.rotation.x = t > off ? mix(0, 0.9, spring(t, off, 3, 0.5)) : -0.9 * popIn(t, sc.T.at + 0.2);
    BB.sci.root.position.set(-1.7, 0.27, 1.7); BB.sci.root.rotation.y = 0.75;
    poseBlob(BB.sci, t, { point: t > T('scientists') ? 'R' : null, mood: t > off ? 'sad' : 'smile', look: [0.7, 0.2], seed: 5 });
    const look = [0, 1.9, 0], zk = ease.inOut(prog(t, th - 0.3, th + 0.6));
    return { world: 'brain', cam: { pos: orbit(look, mix(-0.15, 0.1, ease.inOut(clamp(lt / 6))), mix(15, 13, zk), 3.6), look, fov: 40 }, bg: ['#c5b3ff', '#ffe8f0'] };
  },
  ui(ctx, sc, t) {
    pinTag(ctx, t, [-1.7, 2.4, 1.7], 'SCIENTISTS THOUGHT…', T('scientists'), T('hippocampus') - 0.2, { size: 44, dx: 150 });
    pinTag(ctx, t, [0.1, 1.2, 1.4], 'HIPPOCAMPUS', T('hippocampus'), sc.T.end, { bg: '#ffa94d', fg: '#fff', dy: 60 });
    pinTag(ctx, t, [2.0, 2.7, 1.3], 'OFF', T('switched') - 0.05, sc.T.end, { bg: '#ff6b6b', fg: '#fff', size: 56 });
  },
  review: (sc) => [T('scientists') + 0.3, T('hippocampus') + 0.5, T('yet')],
};

CYKIT.scenes.scan = {
  sfx(sc, S) { S('stamp', T('2025')); S('pin', T('Yale')); S('slideIn', T('put babies')); S('scannerHum', T('scanner')); S('blip', T('pictures') - 0.1); S('power', T('lit up') - 0.1); S('ding', T('recognised')); },
  frame(sc, t, lt) {
    const tin = T('put babies'), sl = ease.inOut(prog(t, tin, T('scanner') + 0.3));
    BB.lbaby.root.position.set(mix(2.6, 0.9, sl), 1.25, 0); BB.lbaby.root.rotation.set(0, 0, Math.PI / 2);
    poseBlob(BB.lbaby, t, { armsUp: 0.2, mood: 'smile', look: [0, 0.6], seed: 7 }); BB.lbaby.pac.visible = true; BB.lbaby.smile.visible = false;
    BB.scanGlow.material.emissiveIntensity = t > T('scanner') ? 1 + 0.6 * Math.sin(t * 10) : 0.2;
    const tp = T('pictures') - 0.1, tl = T('lit up') - 0.1, tr = T('recognised');
    BB.screen.userData.ct.redraw((g, w, h) => {
      g.fillStyle = '#1c2357'; g.fillRect(0, 0, w, h);
      if (t < tp) { textCanvas(g, 'SCANNING…', w / 2, h / 2, 46, '#74c0fc'); return; }
      if (t < tl || t > tr) {
        g.save(); g.translate(w * 0.5, h * 0.5); const k = Math.min(1, popIn(t, t < tl ? tp : tr, 2.6, 0.6)); g.scale(k, k); g.translate(-w * 0.3, -h * 0.4); ICONS.duck(g, w * 0.6, h * 0.8); g.restore();
        if (t > tr) { g.strokeStyle = '#51cf66'; g.lineWidth = 26; g.lineCap = 'round'; const k = prog(t, tr, tr + 0.3); g.beginPath(); g.moveTo(w * 0.62, h * 0.62); g.lineTo(w * 0.62 + 40 * Math.min(1, k * 2), h * 0.62 + 40 * Math.min(1, k * 2)); if (k > 0.5) g.lineTo(w * 0.7 + 90 * (k - 0.5) * 2, h * 0.7 - 120 * (k - 0.5) * 2); g.stroke(); }
        return;
      }
      g.fillStyle = '#ff9fb8'; g.beginPath(); g.ellipse(w / 2, h * 0.5, w * 0.3, h * 0.34, 0, 0, TAU); g.fill();
      const pulse = 0.6 + 0.4 * Math.sin(t * 12); g.fillStyle = `rgba(255,169,77,${pulse})`; g.beginPath(); g.arc(w * 0.52, h * 0.62, 34 + 10 * pulse, 0, TAU); g.fill();
    });
    BB.labSci.root.position.set(2.6, 0.27, 1.9); BB.labSci.root.rotation.y = -0.7;
    poseBlob(BB.labSci, t, { point: t > tp ? 'L' : null, mood: t > tl ? 'o' : 'smile', look: [-0.6, 0.3], seed: 2 });
    const look = [0.7, 1.9, 0];
    return { world: 'lab', cam: { pos: orbit(look, mix(0.3, 0.1, ease.inOut(clamp(lt / 9))), mix(16.5, 14.5, ease.inOut(clamp(lt / 9))), 4.4), look, fov: 40 }, bg: ['#a5d8ff', '#f1fff3'] };
  },
  ui(ctx, sc, t) {
    bigText(ctx, t, '2025', 540, 330, T('2025'), T('put babies'), { size: 170 });
    pinTag(ctx, t, [-0.6, 4.1, 0], 'YALE', T('Yale'), T('pictures'), { bg: '#ffffff' });
    pinTag(ctx, t, [1.3, 4.0, -1.8], 'IT LIT UP!', T('lit up') - 0.05, T('recognised') - 0.05, { bg: '#ffa94d', fg: '#fff' });
    pinTag(ctx, t, [1.3, 4.0, -1.8], 'RECOGNISED!', T('recognised'), sc.T.end, { bg: '#51cf66', fg: '#fff' });
  },
  review: (sc) => [T('2025') + 0.3, T('scanner') + 0.3, T('pictures') + 0.3, T('lit up') + 0.3, T('recognised') + 0.5],
};

CYKIT.scenes.real = {
  sfx(sc, S) { S('stamp', T('year')); S('pin', T('real')); S('giggle', T('memories') + 0.1); },
  frame(sc, t, lt) {
    BB.baby.root.position.set(0, 0.95, 0); BB.baby.root.rotation.y = -0.3;
    poseBlob(BB.baby, t, { hop: Math.abs(Math.sin(t * 7)) * 0.1, armsUp: 0.6, mood: 'smile', look: [0.5, 0.3], seed: 3 }); BB.baby.pac.visible = false;
    showNursery(t, { cake: true, adult: false }); BB.cake.scale.setScalar(popIn(t, sc.T.at + 0.05, 2.4, 0.5) || 0.001); BB.mobile.rotation.y = t * 0.8;
    orbitPolaroids(t, sc.T.at - 1, [0, 2.7, 0], { r: 1.6, s: 0.8 });
    const look = [0.9, 1.6, 0.5];
    return { world: 'nursery', cam: { pos: orbit(look, mix(-0.3, -0.1, ease.inOut(clamp(lt / 2.7))), 11.5, 3.6), look, fov: 40 }, bg: ['#ffc9de', '#fff1d6'] };
  },
  ui(ctx, sc, t) { bigText(ctx, t, '1 YEAR OLD', 540, 330, T('year') - 0.1, sc.T.end, { size: 120 }); pinTag(ctx, t, [0, 0.6, 1.2], 'REAL MEMORIES', T('real'), sc.T.end, { bg: SUN, dy: 40 }); },
};

CYKIT.scenes.vault = {
  sfx(sc, S) { S('mystery', sc.T.at + 0.05); S('pin', T('lead')); S('blip', T('thinks')); S('knock', T('still') - 0.1); S('reveal', T('in there') - 0.1); S('keyFall', T('lost') - 0.05); S('stamp', T('key')); },
  frame(sc, t, lt) {
    const pulse = 0.5 + 0.5 * Math.sin(t * 5), shown = t > T('thinks') - 0.2;
    BB.vglow.material.emissiveIntensity = shown ? 1.2 + pulse * 1.5 : 0.15;
    BB.wheel.rotation.z = Math.sin(lt * 1.2) * 0.12;
    burstParts(BB.vsparks, t, T('in there') - 0.1, [0, 2.8, -0.2], { speed: 2.5, up: 0.5, grav: 0, life: 1.1, stagger: 0.02, flat: 0.2 });
    const tk = T('lost') - 0.1, f = prog(t, tk, tk + 0.4, ease.in);
    const bx = t < tk + 0.4 ? 0 : (t - tk - 0.4) * 1.6, by = t < tk + 0.4 ? mix(6.5, 0.45, f) : 0.45 + Math.abs(Math.sin((t - tk - 0.4) * 9)) * Math.exp(-(t - tk - 0.4) * 3) * 0.8;
    BB.key.visible = t > tk - 0.05; BB.key.position.set(1.2 + bx, by, 1.6); BB.key.rotation.set(Math.PI / 2 - 0.2, 0, (t - tk) * 3 * (1 - clamp(bx / 2)));
    const look = [0.3, 2.3, 0], zk = ease.inOut(prog(t, tk - 0.6, tk + 0.4));
    return { world: 'vault', cam: { pos: orbit(look, mix(0.15, 0.05, zk), mix(13.5, 11.5, ease.inOut(clamp(lt / 5))), mix(3.6, 2.8, zk)), look, fov: 40 }, bg: ['#1b1440', '#4c2f8f'], hemi: [0xb197fc, 0x3b2f8f], exposure: 0.95, shake: t > tk + 0.4 ? Math.exp(-(t - tk - 0.4) * 8) * 0.08 : 0 };
  },
  ui(ctx, sc, t) {
    bigText(ctx, t, 'WHERE DID', 540, 300, sc.T.at + 0.1, T('lead') - 0.1, { size: 120, col: '#ffffff' });
    bigText(ctx, t, 'THEY GO?', 540, 430, sc.T.at + 0.3, T('lead') - 0.1, { size: 120, col: SUN });
    pinTag(ctx, t, [0, 4.9, -0.6], 'STILL IN THERE?', T('still') - 0.05, T('Your') - 0.1, { bg: SUN });
    pinTag(ctx, t, [1.6, 1.7, 1.6], 'LOST THE KEY', T('key') - 0.05, sc.T.end, { bg: '#ff6b6b', fg: '#fff' });
  },
  review: (sc) => [sc.T.at + 0.6, T('in there'), T('key') + 0.4],
};

CYKIT.scenes.end = {
  sfx(sc, S) { S('musicbox', sc.T.at + 0.1); S('reveal', T('birthday')); S('pin', T('could')); S('blip', T('inside')); S('blip', T('You just')); S('knock', T('door') - 0.25); S('stamp', T('find')); },
  frame(sc, t, lt) {
    const span = END_HIT + 0.6 - sc.T.at, k = clamp(lt / span), x = mix(-2.6, 1.6, k);
    BB.walker.root.position.set(x, 0.27, 2.7); BB.walker.root.rotation.y = Math.PI / 2 - 0.25;
    poseBlob(BB.walker, t, { walk: 0.8, speed: 7, hold: true, mood: 'sad', look: [0.6, 0], seed: 9 });
    const sweep = Math.sin(t * 1.4) * 0.5;
    BB.beam.position.set(x + 0.9, 1.0, 2.9 - 0.2); BB.beam.rotation.set(0, 0, Math.PI / 2 + sweep * 0.4 - 0.15);
    BB.beam.position.x = x + 0.6 + 1.3; BB.beam.position.y = 1.0 + Math.sin(-sweep * 0.4) * 0.6;
    const glow = 0.75 + 0.25 * Math.sin(t * 4); BB.glowIn.material.color.setRGB(1, 0.91 * glow + 0.05, 0.66 * glow);
    BB.leaf.rotation.y = -1.05 - 0.12 * Math.sin(t * 2);
    burstParts(BB.dsparks, t, T('birthday') - 0.2 + ((lt * 0.7) % 1) * 0, [0.4, 1.2, 1.6], { speed: 0.6, up: 1.2, grav: 0, life: 1.6, stagger: 0.12, flat: 0.3 });
    const look = [0.3, 1.6, 0.8];
    return { world: 'door', cam: { pos: orbit(look, mix(-0.2, 0.12, ease.inOut(clamp(lt / 5))), mix(15, 13.5, ease.inOut(clamp(lt / 5))), 3.4), look, fov: 40 }, bg: ['#ffb3c6', '#fff1d6'] };
  },
  ui(ctx, sc, t) {
    pinTag(ctx, t, [0.4, 2.2, 1.5], 'FIRST BIRTHDAY?', T('birthday'), T('find') - 0.1, { bg: SUN });
    headline(ctx, t, ["YOU JUST CAN'T", 'FIND THE DOOR.'], T('find') - 0.05, 1e9, { cols: ['#ffffff', SUN], size: 96 });
  },
  review: (sc) => [sc.T.at + 0.8, T('birthday') + 0.4, END_HIT + 0.4],
};
