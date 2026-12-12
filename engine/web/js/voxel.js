// "Voxel" style: a 3D voxel game diorama (Crossy Road / Minecraft-trailer look) for vertical Shorts.
// Models are built voxel by voxel in code and meshed with only their visible faces, with Minecraft-style corner ambient
// occlusion and a little per-voxel colour jitter baked into the vertex colours. Glowing voxels go into a separate HDR
// mesh so they bloom. Frames: soft sun shadows -> HDR MSAA render (optional multi-sample motion blur) -> depth pass ->
// sky gradient + depth of field (tilt-shift miniature look) -> bloom -> ACES, grade, chromatic aberration, grain,
// vignette, blocky wipes -> Canvas 2D game UI on top (captions, banners, labels pinned in 3D, HUD).
// A film is a kit (js/vx-<kit>.js, short.json "kit"):
//   VXKIT.build(VX)                       build every world once (one THREE.Scene; far-apart worlds)
//   VXKIT.scenes[type] = { cues: [fields], prep(sc), sfx(sc, S), frame(sc, t, lt, u) -> state, ui(ctx, sc, t, st), review(sc) }
// A frame state: { world, cam: {pos, look, fov, roll}, focus (Vector3), aperture, bg: [top, bottom], sun: {dir, color, i},
//   hemi: [sky, ground, i], bloom, exposure, sat, tint, flash, shake, hud: {...} }. frame() must be a pure function of t.
'use strict';

const VX = { r: null, scene: null, cam: null, stage: null, ctx: null, scenes: [], worlds: {}, glows: [], noDepth: [] };
const VXKIT = { scenes: {} };
const params = new URLSearchParams(location.search);
const RENDER_W = parseInt(params.get('w') || '1080', 10);
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const col3 = (hex) => new THREE.Color(hex).convertSRGBToLinear();
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };

// ---------------------------------------------------------------- voxel models

class Vox {
  constructor() { this.m = new Map(); }
  static key(x, y, z) { return ((x + 2048) * 4096 + (y + 2048)) * 4096 + (z + 2048); }  // +-2048 per axis (fine models)
  set(x, y, z, c, g = 0) { x = Math.round(x); y = Math.round(y); z = Math.round(z); this.m.set(Vox.key(x, y, z), [x, y, z, c, g]); return this; }
  get(x, y, z) { return this.m.get(Vox.key(x, y, z)); }
  has(x, y, z) { return this.m.has(Vox.key(x, y, z)); }
  del(x, y, z) { this.m.delete(Vox.key(x, y, z)); return this; }
  // c may be a function (x, y, z) -> colour (or null to skip)
  box(x0, y0, z0, x1, y1, z1, c, g = 0) {
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) {
      const cc = typeof c === 'function' ? c(x, y, z) : c; if (cc != null) this.set(x, y, z, cc, g);
    }
    return this;
  }
  sphere(cx, cy, cz, r, c, g = 0, sy = 1) {
    const R = Math.ceil(r);
    for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) for (let z = -R; z <= R; z++) {
      if (x * x + (y / sy) * (y / sy) + z * z <= r * r + 0.3) { const cc = typeof c === 'function' ? c(cx + x, cy + y, cz + z) : c; if (cc != null) this.set(cx + x, cy + y, cz + z, cc, g); }
    }
    return this;
  }
  // straight run of voxels between two points (a fat line with radius r)
  line(a, b, c, r = 0, g = 0) {
    const n = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), Math.abs(b[2] - a[2]))) * 2 + 1;
    for (let i = 0; i <= n; i++) { const k = i / n, x = lerp(a[0], b[0], k), y = lerp(a[1], b[1], k), z = lerp(a[2], b[2], k); if (r > 0) this.sphere(Math.round(x), Math.round(y), Math.round(z), r, c, g); else this.set(x, y, z, c, g); }
    return this;
  }
  each(fn) { for (const v of this.m.values()) fn(v); }
}

// corner AO brightness for 0-3 occluders (Minecraft style)
const AO_CURVE = [1.0, 0.8, 0.64, 0.47];
const AO_FINE = [1.0, 0.98, 0.96, 0.94];
const FINE_ISO = 0.45, FINE_CORE = 0.3;  // surface level of the blurred occupancy; half-size of the kept core of each voxel  // micro voxels: the smooth coarse AO does the heavy lifting

// "Fine" voxels: short.json "voxFine": k (or ?fine=k) splits every model voxel into k^3 micro voxels and rounds the shape
// (a blurred occupancy field >= FINE_ISO, so edges bevel and 1-voxel stairs become slopes; each voxel's core is kept so
// 1-voxel details survive).
// Colours stay per model voxel. voxMesh(vox, { fine: 1 }) opts a model out. Interior micro voxels are stored as
// phantoms (occlude, never drawn) only on the shell of fully buried model voxels.
function fineFactor(vox, o) {
  const k = o.fine ?? (params.has('fine') ? parseInt(params.get('fine'), 10) : (typeof SPEC !== 'undefined' && SPEC && SPEC.voxFine) || 1);
  if (k <= 1 || vox.m.size <= 1) return 1;
  let mx = 0; vox.each(([x, y, z]) => { mx = Math.max(mx, Math.abs(x), Math.abs(y), Math.abs(z)); });
  return Math.max(1, Math.min(k, Math.floor(2000 / (mx + 1))));
}
function refineVox(src, k) {
  const out = new Vox(); out.k = k; out.coarse = src;
  // blurred occupancy ([1 2 1]/4 per axis) for smooth AO: ~0.5 on a flat surface, more in creases, less on edges
  const blur = new Map();
  out.blur = (px, py, pz) => {
    const B = (x, y, z) => {
      const key = Vox.key(x, y, z); let b = blur.get(key);
      if (b === undefined) {
        b = 0;
        for (let a = -1; a <= 1; a++) for (let e = -1; e <= 1; e++) for (let c = -1; c <= 1; c++) if (src.has(x + a, y + e, z + c)) b += (a ? 0.25 : 0.5) * (e ? 0.25 : 0.5) * (c ? 0.25 : 0.5);
        blur.set(key, b);
      }
      return b;
    };
    const x0 = Math.floor(px), y0 = Math.floor(py), z0 = Math.floor(pz), fx = px - x0, fy = py - y0, fz = pz - z0;
    let d = 0;
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) d += (a ? fx : 1 - fx) * (b ? fy : 1 - fy) * (c ? fz : 1 - fz) * B(x0 + a, y0 + b, z0 + c);
    return d;
  };
  // thin parts (1 voxel across on some axis) use plain trilinear occupancy: keeps their thickness, only rounds edges
  const occ = (x, y, z) => (src.has(x, y, z) ? 1 : 0);
  const dens = (px, py, pz) => {
    const x0 = Math.floor(px), y0 = Math.floor(py), z0 = Math.floor(pz), fx = px - x0, fy = py - y0, fz = pz - z0;
    let d = 0;
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) d += (a ? fx : 1 - fx) * (b ? fy : 1 - fy) * (c ? fz : 1 - fz) * occ(x0 + a, y0 + b, z0 + c);
    return d;
  };
  const cells = new Map();
  src.each(([x, y, z]) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) cells.set(Vox.key(x + a, y + b, z + c), [x + a, y + b, z + c]); });
  for (const [cx, cy, cz] of cells.values()) {
    const own = src.get(cx, cy, cz);
    let buried = !!own;
    if (own) for (let a = -1; a <= 1 && buried; a++) for (let b = -1; b <= 1 && buried; b++) for (let c = -1; c <= 1; c++) if (!src.has(cx + a, cy + b, cz + c)) { buried = false; break; }
    const thin = own && ((!occ(cx - 1, cy, cz) && !occ(cx + 1, cy, cz)) || (!occ(cx, cy - 1, cz) && !occ(cx, cy + 1, cz)) || (!occ(cx, cy, cz - 1) && !occ(cx, cy, cz + 1)));
    for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) for (let l = 0; l < k; l++) {
      const fx = cx * k + i, fy = cy * k + j, fz = cz * k + l;
      if (buried) { if (i === 0 || j === 0 || l === 0 || i === k - 1 || j === k - 1 || l === k - 1) out.m.set(Vox.key(fx, fy, fz), [fx, fy, fz, own[3], own[4], 1]); continue; }
      const ox = (i + 0.5) / k - 0.5, oy = (j + 0.5) / k - 0.5, oz = (l + 0.5) / k - 0.5;
      const core = own && Math.max(Math.abs(ox), Math.abs(oy), Math.abs(oz)) < FINE_CORE;
      if (!core && (thin ? dens(cx + ox, cy + oy, cz + oz) < 0.5 : out.blur(cx + ox, cy + oy, cz + oz) < FINE_ISO)) continue;
      let v = own;
      if (!v) {  // a filled concave corner: take the nearest model voxel's colour
        let best = 9;
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
          const n = src.get(cx + a, cy + b, cz + c); if (!n) continue;
          const dd = (ox - a) ** 2 + (oy - b) ** 2 + (oz - c) ** 2; if (dd < best) { best = dd; v = n; }
        }
      }
      out.m.set(Vox.key(fx, fy, fz), [fx, fy, fz, v[3], v[4]]);
    }
  }
  return out;
}
const FACES = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]];  // [axis, sign]

// mesh a Vox: returns a Group with a lit solid mesh and an unlit HDR glow mesh (glow voxels: g > 0 = brightness)
// o: { size (world units per voxel), center: [x, y, z] voxel coordinate that sits at the origin, rough, metal, jitter, shadow }
function voxMesh(vox, o = {}) {
  const kf = fineFactor(vox, o);
  if (kf > 1) vox = refineVox(vox, kf);
  const size = (o.size ?? 1) / kf, ctr = (o.center ?? [0, 0, 0]).map((c) => (c + 0.5) * kf - 0.5), jit = (o.jitter ?? 0.07) * (kf > 1 ? 0.4 : 1);
  const curve = kf > 1 ? AO_FINE : AO_CURVE;
  const solid = { p: [], n: [], c: [], i: [] }, glow = { p: [], n: [], c: [], i: [] };
  const occ = (x, y, z) => { const v = vox.get(x, y, z); return v && !v[4] && !o.noAO ? 1 : 0; };
  // fine models: smooth AO from the blurred model occupancy at each corner
  const softAO = kf > 1 && !o.noAO ? (p) => clamp(1 - (vox.blur((p[0] + 0.5) / kf - 0.5, (p[1] + 0.5) / kf - 0.5, (p[2] + 0.5) / kf - 0.5) - 0.5) * 1.5, 0.5, 1.12) : null;
  const tmp = new THREE.Color();
  vox.each(([x, y, z, c, g, phantom]) => {
    if (phantom) return;
    tmp.set(c).convertSRGBToLinear();
    const j = 1 + (hash(x * 12.9898 + y * 78.233 + z * 37.719) - 0.5) * 2 * jit;
    const tgt = g ? glow : solid;
    for (const [ax, sg] of FACES) {
      const d = [0, 0, 0]; d[ax] = sg;
      const nb = vox.get(x + d[0], y + d[1], z + d[2]);
      if (nb && (!nb[4] || g)) continue;  // hidden face (a glow voxel next to a solid one still shows its face)
      const u = (ax + 1) % 3, w = (ax + 2) % 3;
      const corners = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([cu, cw]) => {
        const p = [x, y, z]; p[ax] += sg > 0 ? 0.5 : -0.5; p[u] += cu - 0.5; p[w] += cw - 0.5;
        let ao = 0;
        if (!g) {
          const su = cu ? 1 : -1, sw = cw ? 1 : -1, b = [x + d[0], y + d[1], z + d[2]];
          const e1 = [0, 0, 0], e2 = [0, 0, 0]; e1[u] = su; e2[w] = sw;
          const s1 = occ(b[0] + e1[0], b[1] + e1[1], b[2] + e1[2]), s2 = occ(b[0] + e2[0], b[1] + e2[1], b[2] + e2[2]);
          const cn = occ(b[0] + e1[0] + e2[0], b[1] + e1[1] + e2[1], b[2] + e1[2] + e2[2]);
          ao = s1 && s2 ? 3 : s1 + s2 + cn;
        }
        return { p, ao, s: softAO && !g ? softAO(p) : 1 };
      });
      // winding: make the quad face outwards
      const A = corners[0].p, B = corners[1].p, C = corners[2].p;
      const cr = (B[(ax + 1) % 3] - A[(ax + 1) % 3]) * (C[(ax + 2) % 3] - A[(ax + 2) % 3]) - (B[(ax + 2) % 3] - A[(ax + 2) % 3]) * (C[(ax + 1) % 3] - A[(ax + 1) % 3]);
      if (cr * sg < 0) corners.reverse();
      const base = tgt.p.length / 3;
      for (const k of corners) {
        tgt.p.push((k.p[0] - ctr[0]) * size, (k.p[1] - ctr[1]) * size, (k.p[2] - ctr[2]) * size);
        tgt.n.push(d[0], d[1], d[2]);
        const b = (g ? g : curve[k.ao] * k.s) * j;
        tgt.c.push(tmp.r * b, tmp.g * b, tmp.b * b);
      }
      // flip the diagonal so AO gradients don't crease (anisotropy fix)
      const a0 = corners[0].ao + corners[2].ao, a1 = corners[1].ao + corners[3].ao;
      if (a0 > a1) tgt.i.push(base + 1, base + 2, base + 3, base + 1, base + 3, base);
      else tgt.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  });
  const grp = new THREE.Group();
  const geo = (b) => { const gm = new THREE.BufferGeometry(); gm.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); gm.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); gm.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); gm.setIndex(b.i); gm.computeBoundingSphere(); return gm; };
  if (solid.p.length) {
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: o.rough ?? 0.82, metalness: o.metal ?? 0, transparent: !!o.transparent, opacity: o.opacity ?? 1 });
    const m = new THREE.Mesh(geo(solid), mat); m.castShadow = o.shadow !== false; m.receiveShadow = true; grp.add(m); grp.userData.solid = m;
  }
  if (glow.p.length) {
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: !!o.transparent });
    const m = new THREE.Mesh(geo(glow), mat); m.castShadow = false; grp.add(m); grp.userData.glow = m;
  }
  return grp;
}

// one voxel model drawn many times (ions, snowflakes, sparks): an InstancedMesh per sub-mesh, shared matrices
function voxInstanced(vox, count, o = {}) {
  const g = voxMesh(vox, o), out = new THREE.Group(), parts = [];
  for (const m of g.children) {
    const im = new THREE.InstancedMesh(m.geometry, m.material, count);
    im.castShadow = m.castShadow; im.receiveShadow = true; im.frustumCulled = false;
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); out.add(im); parts.push(im);
  }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
  out.userData = {
    parts, solid: g.userData.solid && parts[0], glow: g.userData.glow && parts[parts.length - 1],
    // place instance i: pos [x, y, z], rot [rx, ry, rz], scale (number or [x, y, z])
    put(i, pos, rot = [0, 0, 0], s = 1) {
      E.set(rot[0], rot[1], rot[2]); Q.setFromEuler(E); P.set(pos[0], pos[1], pos[2]);
      if (typeof s === 'number') S.set(s, s, s); else S.set(s[0], s[1], s[2]);
      M.compose(P, Q, S); for (const p of parts) p.setMatrixAt(i, M);
    },
    count(n) { for (const p of parts) { p.count = n; p.instanceMatrix.needsUpdate = true; } },
  };
  return out;
}

// pixel-art texture (screens, signs): a small canvas drawn with nearest filtering
function pixelTexture(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const tx = new THREE.CanvasTexture(c); tx.magFilter = THREE.NearestFilter; tx.minFilter = THREE.NearestFilter; tx.generateMipmaps = false;
  tx.encoding = THREE.sRGBEncoding;
  return { c, g: c.getContext('2d'), tx };
}

// camera helpers
function orbit(center, r, h, ang, fov = 32) { return { pos: v3(center.x + Math.sin(ang) * r, center.y + h, center.z + Math.cos(ang) * r), look: center.clone(), fov }; }
function camLerp(a, b, k) { return { pos: a.pos.clone().lerp(b.pos, k), look: a.look.clone().lerp(b.look, k), fov: lerp(a.fov, b.fov, k), roll: lerp(a.roll || 0, b.roll || 0, k) }; }
function shake(cam, t, amt, hz = 23) {
  if (!amt) return cam;
  const o = v3(noise1(t * hz, 1) - 0.5, noise1(t * hz, 2) - 0.5, noise1(t * hz, 3) - 0.5).multiplyScalar(amt);
  return { ...cam, pos: cam.pos.clone().add(o), look: cam.look.clone().add(o.multiplyScalar(0.6)) };
}
function project(v) { const p = v.clone().project(VX.cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z]; }

// ---------------------------------------------------------------- game UI (Canvas 2D, 1080x1920)

const UI = { font: 'Archivo Black', ink: '#1b1640', hot: '#ffd23f' };

// chunky extruded game text: dark extrusion below, thick outline, bright face
function gameText(ctx, str, x, y, size, fill = '#fff', o = {}) {
  ctx.save();
  ctx.font = `400 ${size}px '${o.font || UI.font}'`; ctx.textAlign = o.align || 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const depth = o.depth ?? Math.round(size * 0.09), ink = o.ink || UI.ink;
  ctx.lineWidth = o.stroke ?? size * 0.2; ctx.strokeStyle = ink; ctx.fillStyle = ink;
  for (let k = depth; k >= 1; k -= 1) { ctx.strokeText(str, x, y + k); ctx.fillText(str, x, y + k); }
  ctx.strokeText(str, x, y);
  ctx.fillStyle = fill; ctx.fillText(str, x, y);
  if (o.shine !== false) {  // top highlight band, like moulded plastic
    ctx.save(); ctx.beginPath(); ctx.rect(x - 2000, y - size, 4000, size * 0.62); ctx.clip();
    ctx.globalAlpha = 0.28; ctx.fillStyle = '#ffffff'; ctx.fillText(str, x, y); ctx.restore();
  }
  ctx.restore();
}
function textWidth(ctx, str, size, font = UI.font) { ctx.save(); ctx.font = `400 ${size}px '${font}'`; const w = ctx.measureText(str).width; ctx.restore(); return w; }

// game badge: pops in (back ease, slight tilt), holds, shrinks away. o: { y, color, bg, edge, size, until, rot, sub }
function badge(ctx, str, t, at, o = {}) {
  const until = o.until ?? at + 1.6;
  const k = pop(t, at, 0.32) * (1 - prog(t, until - 0.18, until, ease.in));
  if (k <= 0.001) return;
  const size = o.size || 104, y = o.y ?? 560, pad = size * 0.5;
  let w = textWidth(ctx, str, size) + pad * 2; const sc = Math.min(1, 980 / w); const h = size * 1.5;
  ctx.save(); ctx.translate(W / 2 + (o.x || 0), y); ctx.rotate((o.rot ?? -0.04) * (1 + (1 - k) * 3)); ctx.scale(k * sc, k * sc);
  const bg = o.bg || '#ff4d6d', edge = o.edge || '#a3173a';
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.roundRect(-w / 2 + 8, -h / 2 + 26, w, h, h * 0.28); ctx.fill();
  ctx.fillStyle = edge; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2 + 16, w, h, h * 0.28); ctx.fill();
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h * 0.28); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.beginPath(); ctx.roundRect(-w / 2 + 14, -h / 2 + 10, w - 28, h * 0.32, h * 0.16); ctx.fill();
  ctx.lineWidth = 8; ctx.strokeStyle = UI.ink; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h + 16, h * 0.28); ctx.stroke();
  gameText(ctx, str, 0, 4, size, o.color || '#fff', { depth: Math.round(size * 0.07) });
  if (o.sub) gameText(ctx, o.sub, 0, h * 0.5 + size * 0.55, size * 0.42, '#fff', { depth: 3 });
  ctx.restore();
}

// leader label pinned to a 3D point: dot, elbow line, pill
function pin3d(ctx, world, str, t, at, o = {}) {
  const until = o.until ?? 1e9, k = pop(t, at, 0.3) * (1 - prog(t, until - 0.15, until));
  if (k <= 0.001) return;
  const [x, y, z] = project(world); if (z > 1) return;
  const side = o.side ?? (x < W / 2 ? 1 : -1), size = o.size || 56;
  const lx = x + side * (o.dx ?? 120) * k, ly = y + (o.dy ?? -150) * k;
  ctx.save(); ctx.globalAlpha = Math.min(1, k * 1.5);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [lw, cl] of [[16, UI.ink], [7, '#fff']]) {
    ctx.strokeStyle = cl; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(lx, ly); ctx.lineTo(lx + side * 30, ly); ctx.stroke();
  }
  ctx.fillStyle = UI.ink; ctx.beginPath(); ctx.arc(x, y, 15, 0, TAU); ctx.fill(); ctx.fillStyle = o.color || '#ffd23f'; ctx.beginPath(); ctx.arc(x, y, 9, 0, TAU); ctx.fill();
  const tw = textWidth(ctx, str, size), pw = tw + size * 0.9, ph = size * 1.45;
  let px0 = side > 0 ? lx + 30 : lx - 30 - pw; px0 = clamp(px0, 40, W - 40 - pw);
  ctx.translate(px0 + pw / 2, ly); ctx.scale(k, k);
  ctx.fillStyle = UI.ink; ctx.beginPath(); ctx.roundRect(-pw / 2 - 6, -ph / 2 - 6, pw + 12, ph + 20, ph * 0.4); ctx.fill();
  ctx.fillStyle = o.bg || '#ffffff'; ctx.beginPath(); ctx.roundRect(-pw / 2, -ph / 2, pw, ph, ph * 0.36); ctx.fill();
  ctx.font = `400 ${size}px '${UI.font}'`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = o.color2 || UI.ink; ctx.fillText(str, 0, 4);
  ctx.restore();
}

// captions: 2-3 words, big extruded game type; the spoken word pops yellow
function vxCaption(ctx, t) {
  if (SPEC.captions === false) return;
  const ch = SCN.chunks.find((c) => t >= c.s - 0.04 && t < c.e);
  if (!ch) return;
  const size = SPEC.captionSize || 92, y = SPEC.captionY || 1330, keys = new Set((SPEC.keywords || []).map(normTok));
  const toks = ch.words.map((w) => w.w.replace(/["“”]/g, '').replace(/\.\.\.$/, '').replace(/[.,!?]$/, '').toUpperCase());
  const ws = toks.map((q) => textWidth(ctx, q, size)), sp = size * 0.32, tot = ws.reduce((a, b) => a + b, 0) + sp * (toks.length - 1);
  const k = Math.min(1, 980 / tot) * lerp(0.82, 1, pop(t, ch.s - 0.04, 0.22));
  ctx.save(); ctx.translate(W / 2, y); ctx.scale(k, k);
  let x = -tot / 2;
  toks.forEach((q, i) => {
    const w = ch.words[i], on = t >= w.s - 0.03, now = on && t < (ch.words[i + 1]?.s ?? ch.e);
    const b = now ? 1 + 0.1 * (1 - prog(t, w.s - 0.03, w.s + 0.14)) : 1;
    ctx.save(); ctx.translate(x + ws[i] / 2, 0); ctx.scale(b, b);
    gameText(ctx, q, 0, 0, size, now ? UI.hot : keys.has(normTok(w.w)) ? '#7ff0ff' : on ? '#ffffff' : '#c9cbe0', { shine: false });
    ctx.restore();
    x += ws[i] + sp;
  });
  ctx.restore();
}

// ---------------------------------------------------------------- renderer + post

const POST = {};
const FS_VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
function fsMat(frag, uniforms, extra = {}) {
  return new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, ...extra });
}
function rt(w, h, o = {}) { return new THREE.WebGLRenderTarget(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), { type: THREE.HalfFloatType, depthBuffer: false, ...o }); }

const SHADERS = {
  copyAcc: `uniform sampler2D tSrc; uniform float w; varying vec2 vUv; void main(){ gl_FragColor = texture2D(tSrc, vUv) * w; }`,
  // sky composite + depth of field (scatter-as-gather over a golden-angle disc)
  dof: `#include <packing>
    uniform sampler2D tCol, tDep; uniform vec2 res; uniform float focus, aperture, maxR, near, far; uniform vec3 bgTop, bgBot; uniform float bgGlow;
    varying vec2 vUv;
    float dist(vec2 uv){ float d = unpackRGBAToDepth(texture2D(tDep, uv)); if (d > 0.9999) return far; return -perspectiveDepthToViewZ(d, near, far); }
    float coc(float z){ return clamp(aperture * abs(1.0 - focus / z), 0.0, maxR); }
    vec3 sky(vec2 uv){ vec3 c = mix(bgBot, bgTop, smoothstep(0.0, 1.0, uv.y)); c += bgGlow * bgBot * exp(-pow(length((uv - vec2(0.5, 0.42)) * vec2(1.0, 1.6)) * 2.2, 2.0)); return c; }
    vec3 px(vec2 uv){ vec4 s = texture2D(tCol, uv); return s.rgb + sky(uv) * (1.0 - s.a); }
    void main(){
      float zc = dist(vUv), cc = coc(zc);
      vec3 acc = px(vUv); float wsum = 1.0;
      if (maxR > 0.5) {
        const int N = 56; float ga = 2.39996323;
        for (int i = 1; i < N; i++) {
          float r = maxR * sqrt(float(i) / float(N)); float a = float(i) * ga;
          vec2 uv = vUv + vec2(cos(a), sin(a)) * r / res;
          float zs = dist(uv), cs = coc(zs);
          if (zs > zc) cs = min(cs, cc);            // background never bleeds over a sharper foreground
          float w = smoothstep(r - 1.5, r + 0.5, cs);
          acc += px(uv) * w; wsum += w;
        }
      }
      gl_FragColor = vec4(acc / wsum, 1.0);
    }`,
  // god rays: radial blur of the bright pass toward the light's screen position
  rays: `uniform sampler2D tSrc; uniform vec2 lp; uniform float decay, dens; uniform vec3 col; varying vec2 vUv;
    void main(){ vec2 d = (vUv - lp) * dens / 64.0; vec2 uv = vUv; vec3 c = vec3(0.0); float w = 1.0;
      for (int i = 0; i < 64; i++) { uv -= d; c += texture2D(tSrc, clamp(uv, 0.0, 1.0)).rgb * w; w *= decay; }
      gl_FragColor = vec4(c / 24.0 * col, 1.0); }`,
  bright: `uniform sampler2D tSrc; uniform float thr; varying vec2 vUv; void main(){ vec3 c = texture2D(tSrc, vUv).rgb; float l = max(c.r, max(c.g, c.b)); float k = max(l - thr, 0.0) / max(l, 1e-4); gl_FragColor = vec4(c * k, 1.0); }`,
  down: `uniform sampler2D tSrc; uniform vec2 texel; varying vec2 vUv; void main(){ vec3 c = texture2D(tSrc, vUv + texel * vec2(-1.0, -1.0)).rgb + texture2D(tSrc, vUv + texel * vec2(1.0, -1.0)).rgb + texture2D(tSrc, vUv + texel * vec2(-1.0, 1.0)).rgb + texture2D(tSrc, vUv + texel * vec2(1.0, 1.0)).rgb; gl_FragColor = vec4(c * 0.25, 1.0); }`,
  blur: `uniform sampler2D tSrc; uniform vec2 dir; varying vec2 vUv;
    void main(){ vec3 c = texture2D(tSrc, vUv).rgb * 0.2270270270;
      c += (texture2D(tSrc, vUv + dir * 1.3846153846).rgb + texture2D(tSrc, vUv - dir * 1.3846153846).rgb) * 0.3162162162;
      c += (texture2D(tSrc, vUv + dir * 3.2307692308).rgb + texture2D(tSrc, vUv - dir * 3.2307692308).rgb) * 0.0702702703;
      gl_FragColor = vec4(c, 1.0); }`,
  final: `uniform sampler2D tSrc, b1, b2, b3, b4, tRays; uniform float rays, invert; uniform float bloom, expo, sat, vig, grain, ca, time, flash, wipe, wipeDir, fade; uniform vec3 tint, lift, flashCol, wipeCol;
    varying vec2 vUv;
    vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec2 d = (vUv - 0.5); float r2 = dot(d, d);
      vec3 c;
      c.r = texture2D(tSrc, vUv - d * ca * r2).r; c.g = texture2D(tSrc, vUv).g; c.b = texture2D(tSrc, vUv + d * ca * r2).b;
      vec3 bl = texture2D(b1, vUv).rgb * 0.5 + texture2D(b2, vUv).rgb * 0.7 + texture2D(b3, vUv).rgb * 0.9 + texture2D(b4, vUv).rgb * 1.1;
      c += bl * bloom + texture2D(tRays, vUv).rgb * rays;
      c *= expo * tint;
      c = aces(c);
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, sat);
      c = c + lift * (1.0 - c);
      c *= mix(1.0, 1.0 - vig, smoothstep(0.12, 0.62, r2 * 2.2));
      c = pow(max(c, 0.0), vec3(1.0 / 2.2));
      c += (h(vUv * 1920.0 + time * 61.0) - 0.5) * grain;
      c = mix(c, vec3(1.0) - c, invert);
      c = mix(c, flashCol, flash);
      c = mix(c, vec3(0.0), fade);
      if (wipe > 0.0) {   // blocky diagonal wipe in 9x16 cells
        vec2 cell = floor(vec2(vUv.x * 9.0, (1.0 - vUv.y) * 16.0));
        float k = (cell.x + cell.y) / 24.0; k = wipeDir > 0.0 ? k : 1.0 - k;
        if (k < wipe) c = wipeCol + (h(cell) - 0.5) * 0.04;
      }
      gl_FragColor = vec4(c, 1.0);
    }`,
};

function buildRenderer() {
  const W2 = RENDER_W, H2 = Math.round((RENDER_W * H) / W);
  const glc = document.createElement('canvas'); glc.width = W2; glc.height = H2;
  const r = new THREE.WebGLRenderer({ canvas: glc, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  r.setPixelRatio(1); r.setSize(W2, H2, false); r.autoClear = false;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = true;
  VX.r = r;
  VX.scene = new THREE.Scene();
  VX.cam = new THREE.PerspectiveCamera(32, W2 / H2, 0.5, 900);
  const sun = new THREE.DirectionalLight(0xffffff, 2.0); sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.25; sun.shadow.radius = 4;
  VX.scene.add(sun, sun.target); VX.sun = sun;
  VX.hemi = new THREE.HemisphereLight(0xcfe4ff, 0x4a5470, 0.9); VX.scene.add(VX.hemi);
  VX.depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  POST.scene = rt(W2, H2, { samples: 4, depthBuffer: true });
  POST.acc = rt(W2, H2);
  POST.depth = new THREE.WebGLRenderTarget(Math.round(W2 / 2), Math.round(H2 / 2), { depthBuffer: true });
  POST.dof = rt(W2, H2);
  POST.rays = rt(W2 / 2, H2 / 2);
  POST.lv = [2, 4, 8, 16].map((d) => [rt(W2 / d, H2 / d), rt(W2 / d, H2 / d)]);
  POST.fsScene = new THREE.Scene(); POST.fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  POST.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); POST.quad.frustumCulled = false; POST.fsScene.add(POST.quad);
  POST.m = {
    acc: fsMat(SHADERS.copyAcc, { tSrc: { value: null }, w: { value: 1 } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, transparent: true }),
    dof: fsMat(SHADERS.dof, { tCol: { value: null }, tDep: { value: POST.depth.texture }, res: { value: new THREE.Vector2(W2, H2) }, focus: { value: 50 }, aperture: { value: 0 }, maxR: { value: 0 }, near: { value: 0.5 }, far: { value: 900 }, bgTop: { value: new THREE.Color() }, bgBot: { value: new THREE.Color() }, bgGlow: { value: 0.6 } }),
    rays: fsMat(SHADERS.rays, { tSrc: { value: null }, lp: { value: new THREE.Vector2(0.5, 0.5) }, decay: { value: 0.96 }, dens: { value: 0.9 }, col: { value: new THREE.Color(1, 1, 1) } }),
    bright: fsMat(SHADERS.bright, { tSrc: { value: null }, thr: { value: 1 } }),
    down: fsMat(SHADERS.down, { tSrc: { value: null }, texel: { value: new THREE.Vector2() } }),
    blur: fsMat(SHADERS.blur, { tSrc: { value: null }, dir: { value: new THREE.Vector2() } }),
    final: fsMat(SHADERS.final, {
      tSrc: { value: POST.dof.texture }, b1: { value: POST.lv[0][0].texture }, b2: { value: POST.lv[1][0].texture }, b3: { value: POST.lv[2][0].texture }, b4: { value: POST.lv[3][0].texture },
      tRays: { value: POST.rays.texture }, rays: { value: 0 }, invert: { value: 0 },
      bloom: { value: 0.6 }, expo: { value: 1 }, sat: { value: 1.12 }, vig: { value: 0.35 }, grain: { value: 0.025 }, ca: { value: 0.012 }, time: { value: 0 }, flash: { value: 0 }, wipe: { value: 0 }, wipeDir: { value: 1 }, fade: { value: 0 },
      tint: { value: new THREE.Color(1, 1, 1) }, lift: { value: new THREE.Color(0.02, 0.02, 0.05) }, flashCol: { value: new THREE.Color(1, 1, 1) }, wipeCol: { value: new THREE.Color('#1b1640') },
    }),
  };
}

function pass(mat, target) { POST.quad.material = mat; VX.r.setRenderTarget(target); VX.r.render(POST.fsScene, POST.fsCam); }

// a world is a THREE.Group registered by name; only the active world is visible
function world(name, group) { VX.worlds[name] = group; VX.scene.add(group); group.visible = false; return group; }

function applyState(st) {
  for (const [k, g] of Object.entries(VX.worlds)) g.visible = k === st.world || (st.also || []).includes(k);
  const c = st.cam;
  VX.cam.position.copy(c.pos); VX.cam.fov = c.fov || 32; VX.cam.near = st.near ?? 0.5; VX.cam.far = st.far ?? 900; VX.cam.updateProjectionMatrix();
  VX.cam.up.set(Math.sin(c.roll || 0), Math.cos(c.roll || 0), 0); VX.cam.lookAt(c.look);
  const s = st.sun || {}, ctr = st.shadowAt || c.look, dir = (s.dir || v3(0.55, 1, 0.45)).clone().normalize();
  VX.sun.position.copy(ctr).addScaledVector(dir, 150); VX.sun.target.position.copy(ctr); VX.sun.target.updateMatrixWorld();
  VX.sun.color.set(s.color ?? 0xfff1dd); VX.sun.intensity = s.i ?? 2.0;
  const R = st.shadowR ?? 60, sc = VX.sun.shadow.camera;
  if (sc.right !== R) { sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 1; sc.far = 400; sc.updateProjectionMatrix(); }
  const hm = st.hemi || [0xcfe4ff, 0x4a5470, 0.9];
  VX.hemi.color.set(hm[0]); VX.hemi.groundColor.set(hm[1]); VX.hemi.intensity = hm[2];
}

function stateAt(t) {
  const sc = sceneAt(VX.scenes, t), def = VXKIT.scenes[sc.type];
  const st = def.frame(sc, t, t - sc.T.at, inv(sc.T.at, sc.T.end, t));
  if (st.shake) st.cam = shake(st.cam, t, st.shake);
  applyState(st);
  return { sc, st };
}
function renderScene(t) {
  const res = stateAt(t), r = VX.r;
  r.setRenderTarget(POST.scene); r.setClearColor(0x000000, 0); r.clear(true, true, true);
  r.render(VX.scene, VX.cam);
  return res;
}

function renderFrame(t) {
  const r = VX.r, mb = SPEC.motionBlur, n = params.get('mb') === '0' || !mb ? 1 : mb.samples || 3;
  let src = POST.scene.texture;
  if (n > 1) {  // average n sub-frames across the shutter in HDR, before any post
    const shutter = (mb.shutter ?? 0.5) / FPS;
    r.setRenderTarget(POST.acc); r.setClearColor(0x000000, 0); r.clear(true, false, false);
    for (let k = 0; k < n; k++) {
      renderScene(Math.max(0, Math.min(DURATION - 1e-3, t + ((k + 0.5) / n - 0.5) * shutter)));
      POST.m.acc.uniforms.tSrc.value = POST.scene.texture; POST.m.acc.uniforms.w.value = 1 / n; pass(POST.m.acc, POST.acc);
    }
    src = POST.acc.texture;
  }
  const { sc, st } = n > 1 ? stateAt(t) : renderScene(t);  // the centre time drives depth, post and UI
  // depth for depth of field (opaque geometry only)
  for (const o of VX.noDepth) o.userData.wasVis = o.visible, o.visible = false;
  VX.scene.overrideMaterial = VX.depthMat;
  r.setRenderTarget(POST.depth); r.setClearColor(0xffffff, 1); r.clear(true, true, true); r.render(VX.scene, VX.cam);
  VX.scene.overrideMaterial = null;
  for (const o of VX.noDepth) o.visible = o.userData.wasVis;
  // sky + DOF
  const D = POST.m.dof.uniforms, focusD = st.focus ? st.focus.distanceTo(VX.cam.position) : st.cam.pos.distanceTo(st.cam.look);
  D.tCol.value = src; D.focus.value = focusD; D.near.value = VX.cam.near; D.far.value = VX.cam.far;
  D.aperture.value = (st.aperture ?? 22) * (RENDER_W / 1080); D.maxR.value = Math.min(28, st.maxR ?? 18) * (RENDER_W / 1080);
  const bg = st.bg || ['#8fb8ff', '#e9f2ff']; D.bgTop.value.set(bg[0]).convertSRGBToLinear(); D.bgBot.value.set(bg[1]).convertSRGBToLinear(); D.bgGlow.value = st.bgGlow ?? 0.5;
  pass(POST.m.dof, POST.dof);
  // bloom
  const B = POST.m;
  B.bright.uniforms.tSrc.value = POST.dof.texture; B.bright.uniforms.thr.value = st.bloomThr ?? 0.95; pass(B.bright, POST.lv[0][1]);
  // god rays (st.rays: { at: Vector3 light position, k: strength, col, decay, dens })
  const RY = st.rays;
  if (RY && RY.k > 0) {
    const p = RY.at.clone().project(VX.cam), U = B.rays.uniforms;
    U.tSrc.value = POST.lv[0][1].texture; U.lp.value.set((p.x + 1) / 2, (p.y + 1) / 2); U.decay.value = RY.decay ?? 0.965; U.dens.value = RY.dens ?? 0.9; U.col.value.set(RY.col ?? 0xffffff);
    pass(B.rays, POST.rays);
  }
  let prev = POST.lv[0][1];
  POST.lv.forEach(([a, b], i) => {
    if (i > 0) { B.down.uniforms.tSrc.value = prev.texture; B.down.uniforms.texel.value.set(0.5 / prev.width, 0.5 / prev.height); pass(B.down, b); }
    B.blur.uniforms.tSrc.value = b.texture; B.blur.uniforms.dir.value.set(1 / b.width, 0); pass(B.blur, a);
    B.blur.uniforms.tSrc.value = a.texture; B.blur.uniforms.dir.value.set(0, 1 / a.height); pass(B.blur, b);
    B.blur.uniforms.tSrc.value = b.texture; B.blur.uniforms.dir.value.set(1 / b.width, 0); pass(B.blur, a);
    prev = a;
  });
  const F = B.final.uniforms;
  F.bloom.value = st.bloom ?? 0.55; F.expo.value = st.exposure ?? 1.0; F.sat.value = st.sat ?? 1.15; F.vig.value = st.vig ?? 0.32;
  F.grain.value = 0.022; F.ca.value = st.ca ?? 0.014; F.time.value = t; F.flash.value = clamp(st.flash || 0); F.fade.value = clamp(st.fade || 0);
  F.tint.value.set(st.tint ?? 0xffffff); F.lift.value.set(st.lift ?? 0x05060c);
  F.flashCol.value.set(st.flashCol ?? 0xffffff);
  F.rays.value = RY && RY.k > 0 ? RY.k : 0; F.invert.value = clamp(st.invert || 0);
  // blocky wipe around cuts: covers the last 0.12 s of a scene and uncovers the first 0.12 s of the next
  const i = VX.scenes.indexOf(sc), nx = VX.scenes[i + 1], WP = 0.12;
  let wipe = 0, dir = 1;
  if (nx && nx.cut !== 'hard' && t > nx.T.at - WP) { wipe = inv(nx.T.at - WP, nx.T.at, t) * 1.05; dir = 1; }
  else if (i > 0 && sc.cut !== 'hard' && t < sc.T.at + WP) { wipe = 1.05 - inv(sc.T.at, sc.T.at + WP, t) * 1.05; dir = -1; }
  F.wipe.value = wipe; F.wipeDir.value = dir;
  pass(B.final, null);
  // UI on the 2D stage
  const ctx = VX.ctx;
  ctx.setTransform(VX.stage.width / W, 0, 0, VX.stage.height / H, 0, 0);
  ctx.drawImage(r.domElement, 0, 0, W, H);
  if (VXKIT.hud) VXKIT.hud(ctx, st, t);
  if (VXKIT.scenes[sc.type].ui) VXKIT.scenes[sc.type].ui(ctx, sc, t, st);
  vxCaption(ctx, t);
}
window.renderFrame = renderFrame;

// ---------------------------------------------------------------- boot

function initShort(spec, words) {
  initWords(spec, words);
  VX.scenes = sceneList(spec.scenes);
  VXKIT.build(VX);
  for (const sc of VX.scenes) {
    const def = VXKIT.scenes[sc.type];
    if (!def) throw new Error(`unknown voxel scene type "${sc.type}"`);
    for (const f of def.cues || []) if (sc[f] != null) sc.T[f] = cue(sc[f]);
    if (def.prep) def.prep(sc);
    if (def.sfx) def.sfx(sc, sfx);
    mark(sc.T.at, 0.4);
  }
  if (VXKIT.sfx) VXKIT.sfx(sfx);
  SCN.chunks = captionChunks(spec.captionWords || 3, spec.captionChars || 16);
  SCN.start = VX.scenes[1]?.T.at ?? 0;
  sfx('endhit', END_HIT);
}
window.reviewTimes = () => VX.scenes.flatMap((s) => (VXKIT.scenes[s.type].review ? VXKIT.scenes[s.type].review(s) : [s.T.at + 0.5, (s.T.at + s.T.end) / 2]))
  .map((t) => +Math.min(t, DURATION - 0.05).toFixed(2));

async function boot() {
  VX.stage = document.getElementById('stage');
  VX.stage.width = RENDER_W; VX.stage.height = Math.round((RENDER_W * H) / W);
  VX.ctx = VX.stage.getContext('2d');
  await Promise.all(["400 96px 'Archivo Black'", "800 40px 'Inter'"].map((f) => document.fonts.load(f)));
  const [spec, words] = await Promise.all([fetch('short/short.json').then((r) => r.json()), fetch('short/audio/words.json').then((r) => r.json())]);
  await new Promise((ok, fail) => {
    const el = document.createElement('script'); el.src = `js/vx-${spec.kit}.js`;
    el.onload = ok; el.onerror = () => fail(new Error(`kit script ${el.src} failed to load`)); document.head.appendChild(el);
  });
  buildRenderer();
  initShort(spec, words);
  renderFrame(0.5);  // compile every shader before the first real frame
  window.DURATION = DURATION; window.EVENTS = EVENTS; window.READY = true;
}
function startLive() {
  const audio = new Audio('short/audio/mix.wav'), btn = document.getElementById('play');
  let playing = false;
  const loop = () => { renderFrame(Math.min(audio.currentTime, DURATION - 1 / FPS)); if (playing) requestAnimationFrame(loop); };
  btn.onclick = () => { btn.style.display = 'none'; audio.currentTime = 0; audio.play().catch(() => {}); playing = true; loop(); };
  audio.onended = () => { playing = false; btn.style.display = 'block'; btn.textContent = '↻ REPLAY'; };
  renderFrame(Number(params.get('t') || 0.9));
}
boot().then(() => { if (!params.has('render')) startLive(); }).catch((e) => { document.body.dataset.error = e.message; console.error(e); });
