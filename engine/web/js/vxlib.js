// Shared building blocks for voxel kits: timeline curves, skies, a 5x7 voxel font, a posable blocky character,
// instanced particles (falling, bursts, trails), and extra game UI (speed lines, counters, chips).
'use strict';

const rise = (t, a, b) => smooth(inv(a, b, t));
const fall = (t, a, b) => 1 - smooth(inv(a, b, t));
const bump = (t, a, b) => Math.sin(clamp(inv(a, b, t)) * Math.PI);           // 0 -> 1 -> 0 between a and b
const H1 = (i, s = 0) => hash(i * 17.17 + s * 3.31);
const lerpSky = (a, b, k) => [0, 1].map((i) => '#' + new THREE.Color(a[i]).lerp(new THREE.Color(b[i]), k).getHexString());
const lerpCol = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k);
const at = (base, x, y, z) => base.clone().add(v3(x, y, z));
const camAt = (base, p, l, fov = 38) => ({ pos: at(base, ...p), look: at(base, ...l), fov });
// blend through a list of cameras: keys = [[t, cam], ...] with smooth moves between consecutive keys (each move takes `dur` s)
function camPath(t, keys, dur = 0.7) {
  let c = keys[0][1];
  for (let i = 1; i < keys.length; i++) c = camLerp(c, keys[i][1], ease.inOutSine(clamp(inv(keys[i][0], keys[i][0] + (keys[i][2] ?? dur), t))));
  return c;
}
const drift = (cam, t, amt = 1.5, hz = 0.25) => ({ ...cam, pos: cam.pos.clone().add(v3(Math.sin(t * hz * TAU) * amt, Math.sin(t * hz * 1.3 * TAU + 1) * amt * 0.4, 0)) });

// ------------------------------------------------------------ 5x7 voxel font
const FONT57 = {
  A: '01110100011000111111100011000110001', B: '11110100011000111110100011000111110', C: '01110100011000010000100001000101110', D: '11110100011000110001100011000111110',
  E: '11111100001000011110100001000011111', F: '11111100001000011110100001000010000', G: '01110100011000010111100011000101111', H: '10001100011000111111100011000110001',
  I: '01110001000010000100001000010001110', J: '00111000100001000010000101001001100', K: '10001100101010011000101001001010001', L: '10000100001000010000100001000011111',
  M: '10001110111010110101100011000110001', N: '10001110011010110011100011000110001', O: '01110100011000110001100011000101110', P: '11110100011000111110100001000010000',
  Q: '01110100011000110001101011001001101', R: '11110100011000111110101001001010001', S: '01111100001000001110000010000111110', T: '11111001000010000100001000010000100',
  U: '10001100011000110001100011000101110', V: '10001100011000110001100010101000100', W: '10001100011000110101101011010101010', X: '10001100010101000100010101000110001',
  Y: '10001100010101000100001000010000100', Z: '11111000010001000100010001000011111',
  0: '01110100011001110101110011000101110', 1: '00100011000010000100001000010001110', 2: '01110100010000100010001000100011111', 3: '11111000100010000010000011000101110',
  4: '00010001100101010010111110001000010', 5: '11111100001111000001000011000101110', 6: '00110010001000011110100011000101110', 7: '11111000010001000100010000100001000',
  8: '01110100011000101110100011000101110', 9: '01110100011000101111000010001001100',
  '%': '11000110010001000100010001001100011', '!': '00100001000010000100001000000000100', '?': '01110100010000100010001000000000100', '+': '00000001000010011111001000010000000',
  '-': '00000000000000011111000000000000000', '.': '00000000000000000000000000110001100', ':': '00000011000110000000011000110000000', "'": '00100001000100000000000000000000000',
};
// write str into a Vox, left-aligned at (x, y, z) top-left; glyphs 5 wide, 7 tall, `depth` deep, letter spacing 1; returns width
function voxText(v, str, x, y, z, c, g = 0, depth = 1, s = 1) {
  let cx = x;
  for (const ch of String(str).toUpperCase()) {
    const p = FONT57[ch];
    if (p) for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) if (p[j * 5 + i] === '1') v.box(cx + i * s, y - j * s, z, cx + i * s + s - 1, y - j * s - s + 1, z + depth - 1, c, g);
    cx += 6 * s;
  }
  return cx - x - s;
}
const voxTextW = (str, s = 1) => String(str).length * 6 * s - s;

// ------------------------------------------------------------ a posable blocky character (Crossy Road proportions)
// o: { skin, hair, shirt, pants, shoes, eye, hat(v) -> adds voxels to the head (head spans x -4..3, y 0..7, z -4..3, face at +z),
//      size (world units per voxel, default 0.5), beard, mouth: 'smile' | 'o' }
// returns { root, head, body, armL, armR, legL, legR, mouthO, pose(p) } ; feet at y = 0, faces +z
function voxChar(o = {}) {
  const C = { skin: 0xf2c29b, hair: 0x4a2f20, shirt: 0x3d7bd9, pants: 0x2e3550, shoes: 0x22232b, eye: 0x15121c, ...o };
  const S = o.size ?? 0.5, part = (vox, ctr) => { const m = voxMesh(vox, { size: S, center: ctr, jitter: 0.05 }); const g = new THREE.Group(); g.add(m); return g; };
  // head (pivot at the neck)
  const h = new Vox();
  h.box(-4, 0, -4, 3, 7, 3, C.skin);
  h.box(-4, 6, -4, 3, 7, 3, C.hair); h.box(-4, 2, -4, 3, 5, -4, C.hair); h.box(-4, 4, -4, -4, 5, 1, C.hair); h.box(3, 4, -4, 3, 5, 1, C.hair);
  for (const x of [-3, 1]) { h.box(x, 3, 4, x + 1, 4, 4, C.eye); h.set(x + 1, 4, 4, 0xffffff); }
  if (o.blush !== false) { h.set(-4, 2, 4, 0xff9a9a); h.set(3, 2, 4, 0xff9a9a); }
  if (o.beard) h.box(-4, 0, 3, 3, 1, 4, o.beard);
  else h.box(-1, 1, 4, 0, 1, 4, 0x8a3b3b);
  if (o.hat) o.hat(h);
  const head = part(h, [-0.5, 0, -0.5]);
  const mo = new Vox(); mo.box(-2, 0, 4, 1, 2, 4, 0x3a1020); mo.box(-1, 0, 4, 0, 0, 4, 0xff6b81);
  const mouthO = voxMesh(mo, { size: S, center: [-0.5, 0, -0.5], noAO: true }); mouthO.visible = false; head.add(mouthO);
  // body (pivot at the hips)
  const b = new Vox(); b.box(-4, 0, -2, 3, 8, 2, C.shirt); if (o.belt) b.box(-4, 0, -2, 3, 0, 2, o.belt);
  if (o.badgeCol) b.box(1, 6, 3, 2, 7, 3, o.badgeCol);
  const body = part(b, [-0.5, 0, 0]);
  const arm = () => { const a = new Vox(); a.box(-1, -8, -1, 1, 0, 1, (x, y) => (y <= -7 ? C.skin : C.shirt)); return part(a, [0, 0, 0]); };
  const leg = () => { const l = new Vox(); l.box(-1, -8, -2, 1, -1, 2, (x, y, z) => (y <= -7 ? (z >= 2 ? C.shoes : C.shoes) : C.pants)); return part(l, [0, -0.5, 0]); };
  const root = new THREE.Group(), hips = new THREE.Group(); hips.position.y = 8 * S; root.add(hips);
  hips.add(body);
  const legL = leg(), legR = leg(); legL.position.set(-2 * S, 0, 0); legR.position.set(2 * S, 0, 0); hips.add(legL, legR);
  const armL = arm(), armR = arm(); armL.position.set(-5.5 * S, 8.5 * S, 0); armR.position.set(5.5 * S, 8.5 * S, 0); hips.add(armL, armR);
  head.position.set(0, 9 * S, 0); hips.add(head);
  const ch = { root, hips, head, body, armL, armR, legL, legR, mouthO, S };
  ch.pose = (p = {}) => {
    for (const k of ['head', 'body', 'armL', 'armR', 'legL', 'legR', 'hips']) { const r = p[k] || [0, 0, 0]; ch[k].rotation.set(r[0], r[1], r[2]); }
    if (p.armL == null) ch.armL.rotation.z = -0.08; if (p.armR == null) ch.armR.rotation.z = 0.08;
    mouthO.visible = !!p.open;
  };
  // walking / running cycle pose (phase in radians, amt 0-1)
  ch.walk = (ph, amt = 1, extra = {}) => ch.pose({ armL: [Math.sin(ph) * 0.9 * amt, 0, -0.1], armR: [-Math.sin(ph) * 0.9 * amt, 0, 0.1], legL: [-Math.sin(ph) * 0.8 * amt, 0, 0], legR: [Math.sin(ph) * 0.8 * amt, 0, 0], ...extra });
  ch.pose();
  return ch;
}

// ------------------------------------------------------------ particles
// one voxel drawn many times: { ps.userData.put/count } ; colour + glow (0 = lit)
function vxParticles(parent, n, color = 0xffffff, glow = 1.2, size = 1) {
  const v = new Vox(); v.set(0, 0, 0, color, glow);
  const ps = voxInstanced(v, n, { size, noAO: true }); ps.userData.n = n; parent.add(ps); return ps;
}
// give each instance its own colour from a palette
function tintParticles(ps, pal) {
  for (const p of ps.userData.parts) { for (let i = 0; i < ps.userData.n; i++) p.setColorAt(i, new THREE.Color(pal[i % pal.length])); p.instanceColor.needsUpdate = true; }
}
// explosion / confetti burst at t0 from origin (local coords of the particles' parent). o: { speed, up, grav, spread, life, scale, n, seed, flat }
function burst(ps, t, t0, origin, o = {}) {
  const lt = t - t0, n = Math.min(ps.userData.n, o.n ?? ps.userData.n), life = o.life ?? 1.6;
  if (lt < 0 || lt > life) { ps.userData.count(0); return; }
  const sp = o.speed ?? 30, grav = o.grav ?? 30, up = o.up ?? 0.6, sd = o.seed ?? 0;
  for (let i = 0; i < n; i++) {
    const a = H1(i, 1 + sd) * TAU, el = (H1(i, 2 + sd) - 0.5) * Math.PI * (o.spread ?? 1) + up, v = sp * (0.4 + H1(i, 3 + sd) * 0.8);
    const dx = Math.cos(a) * Math.cos(el) * v, dz = Math.sin(a) * Math.cos(el) * v * (o.flat ?? 1), dy = Math.sin(el) * v;
    const drag = (1 - Math.exp(-lt * 2.2)) / 2.2;
    ps.userData.put(i, [origin.x + dx * drag, origin.y + dy * drag - grav * lt * lt * 0.5, origin.z + dz * drag], [lt * 7 + i, lt * 5 + i * 2, 0], (o.scale ?? 1) * (0.5 + H1(i, 4 + sd) * 0.8) * (1 - Math.pow(lt / life, 3)));
  }
  ps.userData.count(n);
}
// endless fall (snow, rain, ash) in a box: area [x0, x1, z0, z1, yTop, yBottom]; k 0-1 amount
function fallField(ps, t, area, k = 1, o = {}) {
  const n = Math.round(ps.userData.n * clamp(k)), [x0, x1, z0, z1, yt, yb] = area, hgt = yt - yb, sp0 = o.speed ?? 9, wind = o.wind ?? 0.15;
  for (let i = 0; i < n; i++) {
    const sp = sp0 * (0.7 + H1(i, 3) * 0.6), fallen = (((t * sp + H1(i, 4) * hgt) % hgt) + hgt) % hgt;
    const x = lerp(x0, x1, H1(i, 1)) + fallen * wind + (o.wobble ?? 0.8) * Math.sin(t * 1.3 + i), z = lerp(z0, z1, H1(i, 2));
    ps.userData.put(i, [x, yt - fallen, z], o.stretch ? [0, 0, 0] : [t * 2 + i, t * 1.7 + i * 2, 0], o.stretch ? [o.size ?? 0.5, o.stretch, o.size ?? 0.5] : (o.size ?? 0.5) * (0.6 + H1(i, 5) * 0.8));
  }
  ps.userData.count(n);
}
// rising bubbles / sparks / heat (loop), area [x0, x1, z0, z1, yBottom, yTop]
function riseField(ps, t, area, k = 1, o = {}) {
  const n = Math.round(ps.userData.n * clamp(k)), [x0, x1, z0, z1, yb, yt] = area, hgt = yt - yb, sp0 = o.speed ?? 6;
  for (let i = 0; i < n; i++) {
    const sp = sp0 * (0.6 + H1(i, 3) * 0.8), up = (((t * sp + H1(i, 4) * hgt) % hgt) + hgt) % hgt, lt = up / hgt;
    const x = lerp(x0, x1, H1(i, 1)) + Math.sin(t * 2 + i * 1.7) * (o.wobble ?? 0.6), z = lerp(z0, z1, H1(i, 2));
    ps.userData.put(i, [x, yb + up, z], [0, t + i, 0], (o.size ?? 0.6) * (0.6 + H1(i, 5) * 0.7) * Math.sin(lt * Math.PI));
  }
  ps.userData.count(n);
}

// ------------------------------------------------------------ floating island (any palette)
// o: { R, top: [c1, c2], mid: [c1, c2], deep: [c1, c2], depth, bumps, seed } -> { v, topAt(x, z) }
function voxIsland(o = {}) {
  const v = new Vox(), R = o.R ?? 26, tops = new Map(), sd = o.seed ?? 0;
  const pick = (pair, n) => (n < 0.5 ? pair[0] : pair[1]);
  for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) {
    const a = Math.atan2(z, x), rr = R * (0.84 + 0.1 * Math.sin(a * 3 + 1 + sd) + 0.06 * Math.sin(a * 7 + 2 + sd));
    const d = Math.hypot(x, z) / rr; if (d > 1) continue;
    const top = Math.round((o.bumps ?? 1) * (0.9 * Math.sin(x * 0.21 + 1 + sd) * Math.cos(z * 0.18) + 0.8 * Math.sin((x + z) * 0.13)) - (d > 0.9 ? 1 : 0));
    const bottom = -Math.round(5 + Math.pow(1 - d, 1.3) * (o.depth ?? 22) + hash(x * 13 + z * 7 + sd) * 3);
    tops.set(x + ',' + z, top);
    for (let y = bottom; y <= top; y++) {
      const dep = top - y, n = hash(x * 3.1 + y * 5.3 + z * 7.7 + sd);
      v.set(x, y, z, dep < 2 ? pick(o.top || [0x6cc24a, 0x5aae3c], n) : dep < 7 ? pick(o.mid || [0x7a5236, 0x5f3f2b], n) : pick(o.deep || [0x7c8496, 0x5d6475], n));
    }
  }
  return { v, topAt: (x, z) => (tops.get(Math.round(x) + ',' + Math.round(z)) ?? 0) + 1 };
}
function voxTree(v, x0, y0, z0, h = 10, leaf = [0x4caf50, 0x3d9142], trunk = 0x6b4529) {
  v.box(x0, y0, z0, x0, y0 + h - 4, z0, trunk);
  v.sphere(x0, y0 + h - 2, z0, 3.2, (x, y, z) => (hash(x * 3 + y * 5 + z * 7) < 0.5 ? leaf[0] : leaf[1]), 0, 0.9);
}

// ------------------------------------------------------------ extra game UI
// anime speed lines radiating from (cx, cy), strongest at k = 1
function speedLines(ctx, t, k, o = {}) {
  if (k <= 0.01) return;
  const cx = o.x ?? W / 2, cy = o.y ?? H / 2, n = o.n ?? 70, r0 = o.r0 ?? 300;
  ctx.save(); ctx.globalAlpha = clamp(k) * (o.alpha ?? 0.85); ctx.fillStyle = o.color || '#ffffff';
  const f = Math.floor(t * 24);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + hash(i + f * 13) * 0.08, w = 0.006 + hash(i * 3 + f) * 0.012, r = r0 + hash(i * 7 + f) * 220;
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    ctx.lineTo(cx + Math.cos(a - w) * 2400, cy + Math.sin(a - w) * 2400); ctx.lineTo(cx + Math.cos(a + w) * 2400, cy + Math.sin(a + w) * 2400); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
// rounded game chip with a label and a big value (counters, scores). o: { w, h, bg, color, align: 'left' | 'right' }
function chip(ctx, label, value, x, y, o = {}) {
  const w = o.w ?? 360, h = o.h ?? 120;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.roundRect(x + 6, y + 14, w, h, 30); ctx.fill();
  ctx.fillStyle = o.edge || UI.ink; ctx.beginPath(); ctx.roundRect(x, y + 8, w, h, 30); ctx.fill();
  ctx.fillStyle = o.bg || 'rgba(27,22,64,0.88)'; ctx.beginPath(); ctx.roundRect(x, y, w, h, 30); ctx.fill();
  ctx.lineWidth = 6; ctx.strokeStyle = UI.ink; ctx.beginPath(); ctx.roundRect(x, y, w, h + 8, 30); ctx.stroke();
  ctx.font = `400 ${o.labelSize ?? 30}px '${UI.font}'`; ctx.fillStyle = o.labelCol || 'rgba(255,255,255,0.75)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + 30);
  gameText(ctx, String(value), x + w / 2, y + h * 0.64, o.size ?? 58, o.color || UI.hot, { depth: 4 });
  ctx.restore();
}
// a punchy number that pops on every change (counters): draws at (x, y)
function popNumber(ctx, str, x, y, size, t, changedAt, col = '#fff') {
  const b = 1 + 0.35 * (1 - prog(t, changedAt, changedAt + 0.18));
  ctx.save(); ctx.translate(x, y); ctx.scale(b, b); gameText(ctx, str, 0, 0, size, col); ctx.restore();
}
// big title card text that slams in (scale from 2.2 to 1) and leaves; o: { y, size, color, until, rot }
function slam(ctx, str, t, t0, o = {}) {
  const until = o.until ?? t0 + 1.2, k = prog(t, t0, t0 + 0.16, ease.out), out = prog(t, until - 0.15, until);
  if (t < t0 || out >= 1) return;
  const sc = lerp(2.4, 1, k) * (1 - out * 0.4), size = o.size ?? 150;
  const w = textWidth(ctx, str, size), fit = Math.min(1, 1000 / w);
  ctx.save(); ctx.globalAlpha = clamp(k * 3) * (1 - out); ctx.translate(W / 2, o.y ?? 520); ctx.rotate(o.rot ?? -0.05); ctx.scale(sc * fit, sc * fit);
  gameText(ctx, str, 0, 0, size, o.color || UI.hot, { depth: Math.round(size * 0.1) });
  ctx.restore();
}
