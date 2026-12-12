// "Cinema3D" style: a re-engineering of the viral 3D curiosity-gap short (Zack D. Films family). Rules:
// a real lit 3D scene (three.js on the GPU) with glossy PBR materials and studio reflections, the camera always
// moving (push-ins, macro dives into the tiny detail), hard cuts between shots, exploded views and cross-sections
// that reveal "how it really works", labels pinned to 3D points, big clean captions.
// This file is the engine; each topic is a "kit" (js/c3-<kit>.js) chosen by short.json "kit":
//   C3KITS[name] = { build(C3), shots: { type: (sc, t, u) => state }, apply(state, t), overlay(ctx, sc, state, t),
//                    cues: [scene fields to resolve], sfx(S) }
'use strict';

const C3 = { r: null, scene: null, cam: null, obj: {}, shots: [], kit: null };
const C3KITS = {};
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- helpers shared by kits ----------

function roundedShape(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
function holeOf(shape) { const p = new THREE.Path(); p.setFromPoints(shape.getPoints(48).reverse()); return p; }

function canvasTexture(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tx = new THREE.CanvasTexture(c); if (srgb) tx.encoding = THREE.sRGBEncoding;
  tx.anisotropy = 8; return tx;
}
function gradTexture(stops, w = 16, h = 512) {
  return canvasTexture(w, h, (g) => { const gr = g.createLinearGradient(0, 0, 0, h); stops.forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
}
function blobTexture(seed, fog = false) {  // soft cloud puff / fog patch / spray
  return canvasTexture(256, 256, (g) => {
    const r = rng(seed);
    for (let i = 0; i < (fog ? 60 : 18); i++) {
      const x = 128 + (r() - 0.5) * (fog ? 230 : 150), y = 128 + (r() - 0.5) * (fog ? 230 : 70), rad = (fog ? 30 : 40) + r() * 50;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(255,255,255,${fog ? 0.22 : 0.5})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    }
  });
}
function noiseTexture(seed, base, amp, size = 512, rep = 1) {  // grainy surface (asphalt, concrete, rubber)
  const tx = canvasTexture(size, size, (g) => {
    const img = g.createImageData(size, size), r = rng(seed), [br, bg, bb] = base;
    for (let p = 0; p < img.data.length; p += 4) { const n = (r() + r() - 1) * amp; img.data[p] = br + n; img.data[p + 1] = bg + n; img.data[p + 2] = bb + n; img.data[p + 3] = 255; }
    g.putImageData(img, 0, 0);
  });
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(rep, rep); return tx;
}

// Radiance .hdr (RGBE, new-style RLE) -> half-float equirect texture. Poly Haven CC0 HDRIs live in assets/hdri/.
function parseHDR(buf) {
  const b = new Uint8Array(buf);
  let pos = 0;
  const line = () => { let s = ''; while (pos < b.length && b[pos] !== 10) s += String.fromCharCode(b[pos++]); pos++; return s; };
  let l; while ((l = line()) !== '') { /* header */ }
  const m = line().match(/-Y (\d+) \+X (\d+)/);
  const h = +m[1], w = +m[2];
  const rgba = new Uint16Array(w * h * 4), row = new Uint8Array(w * 4), toHalf = THREE.DataUtils.toHalfFloat;
  for (let y = 0; y < h; y++) {
    pos += 4;  // 2, 2, width hi, width lo
    for (let c = 0; c < 4; c++) {
      let x = 0;
      while (x < w) {
        let n = b[pos++];
        if (n > 128) { n -= 128; const v = b[pos++]; while (n--) row[(x++) * 4 + c] = v; }
        else while (n--) row[(x++) * 4 + c] = b[pos++];
      }
    }
    const out = (h - 1 - y) * w * 4;  // first scanline is the top of the image
    for (let x = 0; x < w; x++) {
      const e = row[x * 4 + 3], f = e ? Math.pow(2, e - 136) : 0;
      rgba[out + x * 4] = toHalf(row[x * 4] * f); rgba[out + x * 4 + 1] = toHalf(row[x * 4 + 1] * f); rgba[out + x * 4 + 2] = toHalf(row[x * 4 + 2] * f); rgba[out + x * 4 + 3] = toHalf(1);
    }
  }
  const tx = new THREE.DataTexture(rgba, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  tx.mapping = THREE.EquirectangularReflectionMapping; tx.magFilter = tx.minFilter = THREE.LinearFilter; tx.needsUpdate = true;
  return tx;
}

window.loadStyleAssets = async () => {  // fetch the kit's HDRI before initShort builds the scene
  const spec = await (await fetch('short/short.json')).json();
  const kit = C3KITS[spec.kit || 'window'];
  const name = spec.hdri ?? kit?.hdri;
  if (name) C3.hdr = parseHDR(await (await fetch(`assets/hdri/${name}.hdr`)).arrayBuffer());
  if (kit?.load) await kit.load(C3);  // kit-specific assets (3D models etc.)
};

function studioEnv(renderer) {  // reflections: a soft studio box with a few bright panels (RoomEnvironment-like)
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({ color: 0x8a95a8, side: THREE.BackSide })));
  const panel = (w, h, x, y, z, ry, c = 0xffffff) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c })); m.position.set(x, y, z); m.rotation.y = ry; s.add(m); };
  panel(8, 3, 0, 8, -2, 0); panel(3, 6, -9.5, 2, 0, Math.PI / 2, 0xdfefff); panel(3, 6, 9.5, 1, 2, -Math.PI / 2, 0xfff1dc); panel(10, 2, 0, -3, -9.5, 0, 0x9fc7ff);
  return new THREE.PMREMGenerator(renderer).fromScene(s, 0.03).texture;
}

function arrowMesh(color, len = 0.3, rad = 0.02) {  // an arrow pointing along +z, tail at the origin
  const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.5, roughness: 0.4, toneMapped: false });  // diagram colours stay punchy
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, len * 0.7, 16), mat); shaft.rotation.x = Math.PI / 2; shaft.position.z = len * 0.35;
  const head = new THREE.Mesh(new THREE.ConeGeometry(rad * 2.6, len * 0.3, 20), mat); head.rotation.x = Math.PI / 2; head.position.z = len * 0.85;
  g.add(shaft, head); return g;
}

function camPath(a, b, u) { return { pos: a.pos.clone().lerp(b.pos, u), look: a.look.clone().lerp(b.look, u), fov: lerp(a.fov, b.fov, u) }; }
function project(v) { const p = v.clone().project(C3.cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z]; }

function label3d(ctx, v, text, sub, t, at, side = 1, color = '#ffffff') {  // leader-line label pinned to a 3D point
  const k = prog(t, at, at + 0.35, ease.out);
  if (k <= 0) return;
  const [x, y] = project(v);
  ctx.font = "400 50px 'Archivo Black'";
  const tw = Math.max(ctx.measureText(text).width, sub ? ctx.measureText(sub).width * 0.75 : 0);
  if (side > 0 && x + 205 + tw > W - 30) side = -1; else if (side < 0 && x - 205 - tw < 30) side = 1;  // keep it on screen
  const lx = x + side * 150, ly = y - 110;
  ctx.save(); ctx.globalAlpha = k; ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 8;
  ctx.beginPath(); ctx.arc(x, y, 9, 0, TAU); ctx.fillStyle = color; ctx.fill();
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(lerp(x, lx, k), lerp(y, ly, k)); ctx.lineTo(lerp(x, lx, k) + side * 40 * k, lerp(y, ly, k)); ctx.stroke();
  ctx.font = "400 50px 'Archivo Black'"; ctx.textAlign = side > 0 ? 'left' : 'right'; ctx.textBaseline = 'middle';
  let tx = lx + side * 55;  // clamp the text inside the frame even when both sides are tight
  if (side > 0) tx = Math.min(tx, W - 30 - tw); else tx = Math.max(tx, 30 + tw);
  ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.strokeText(text, tx, ly);
  ctx.fillStyle = color; ctx.fillText(text, tx, ly);
  if (sub) { ctx.font = "600 34px 'Inter'"; ctx.lineWidth = 8; ctx.strokeText(sub, tx, ly + 46); ctx.fillStyle = '#e8eef5'; ctx.fillText(sub, tx, ly + 46); }
  ctx.restore();
}

function banner(ctx, text, y, t, at, color = '#ffd23f', bg = 'rgba(0,0,0,0.6)') {  // big centred badge ("2x FARTHER")
  const k = pop(t, at, 0.3);
  if (k <= 0) return;
  ctx.save(); ctx.translate(W / 2, y);
  ctx.font = "400 96px 'Archivo Black'"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(text).width + 70;
  ctx.scale(k * Math.min(1, (W - 80) / w), k * Math.min(1, (W - 80) / w));  // never wider than the frame
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(-w / 2, -70, w, 140, 26); ctx.fill();
  ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.strokeText(text, 0, 6); ctx.fillStyle = color; ctx.fillText(text, 0, 6);
  ctx.restore();
}

// ---------- engine ----------

function buildBase(kit) {
  const stage = document.getElementById('stage');
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1); r.setSize(stage.width, stage.height, false);
  r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = kit.exposure ?? 0.9;
  if (kit.shadows) { r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; }
  const scene = new THREE.Scene();
  scene.environment = C3.hdr ? new THREE.PMREMGenerator(r).fromEquirectangular(C3.hdr).texture : studioEnv(r);  // real image-based light when the kit has an HDRI
  C3.r = r; C3.scene = scene; C3.cam = new THREE.PerspectiveCamera(40, stage.width / stage.height, 0.01, 300);
  C3.obj.studio = gradTexture([[0, '#1b2233'], [0.55, '#0b0f18'], [1, '#05070b']]);
}

function initShort(spec, words) {
  initWords(spec, words);
  const kit = C3KITS[spec.kit || 'window'];
  if (!kit) throw new Error(`unknown cinema3d kit "${spec.kit}"`);
  C3.kit = kit;
  buildBase(kit);
  kit.build(C3);
  C3.shots = sceneList(spec.scenes);
  C3.shots.forEach((sc, i) => {
    for (const k of kit.cues || []) if (sc[k]) sc.T[k] = cue(sc[k]);
    if (!kit.shots[sc.type]) throw new Error(`kit "${spec.kit}" has no shot "${sc.type}"`);
    if (i) { mark(sc.T.at); sfx('sample', sc.T.at - 0.02, { name: 'impactSoft_medium', gain: -24 }); sfx('whoosh', sc.T.at - 0.15, { gain: -22 }); }
  });
  if (kit.sfx) kit.sfx((type) => C3.shots.find((s) => s.type === type));
  SCN.chunks = captionChunks(spec.captionWords || 3, spec.captionChars || 16);  // short.json captionWords/captionChars/captionSize
  C3.capSize = spec.captionSize || 84;
}

function drawComposition(ctx, t) {
  const sc = sceneAt(C3.shots, t), u = inv(sc.T.at, sc.T.end, t);
  const st = C3.kit.shots[sc.type](sc, t, u);
  C3.kit.apply(st, t, sc);
  C3.cam.position.copy(st.cam.pos); C3.cam.fov = st.cam.fov; C3.cam.updateProjectionMatrix(); C3.cam.lookAt(st.cam.look);
  C3.r.render(C3.scene, C3.cam);
  ctx.drawImage(C3.r.domElement, 0, 0, W, H);
  lens(ctx, st);
  if (C3.kit.overlay) C3.kit.overlay(ctx, sc, st, t);
  drawCaption(ctx, t, { y: 1450, size: C3.capSize || 84, font: 'Archivo Black', upper: false, fill: '#fff', hot: '#ffd23f', stroke: 'rgba(0,0,0,0.85)', strokeW: 14 });
}

// ---------- lens: bloom + depth of field, done on the 2D canvas after the 3D pass (labels/captions stay crisp) ----------
// st.focus: 3D point kept sharp (default: where the camera looks); st.dof: blur strength 0-1 (default 0.55); st.bloom: 0-1
const LENS = {};
function lensBuf(k, w, h) { if (!LENS[k]) { LENS[k] = document.createElement('canvas'); LENS[k].width = w; LENS[k].height = h; } return LENS[k]; }
function lens(ctx, st) {
  const src = C3.r.domElement, w = Math.round(src.width / 4), h = Math.round(src.height / 4);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const cw = ctx.canvas.width, ch = ctx.canvas.height;
  const dof = st.dof ?? C3.kit.lens?.dof ?? 0.55;
  if (dof > 0) {  // blurred copy with a soft sharp hole around the focus point
    const b = lensBuf('dof', w, h), g = b.getContext('2d');
    g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h);
    g.filter = `blur(${(2 + 4 * dof).toFixed(1)}px)`; g.drawImage(src, 0, 0, w, h); g.filter = 'none';
    const [fx, fy] = project(st.focus || st.cam.look), r = (st.focusR ?? 0.3) * h;
    const m = g.createRadialGradient(fx / W * w, fy / H * h, r * 0.45, fx / W * w, fy / H * h, r * 1.6);
    m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = m; g.fillRect(0, 0, w, h);
    ctx.globalAlpha = Math.min(1, 0.4 + dof); ctx.drawImage(b, 0, 0, cw, ch); ctx.globalAlpha = 1;
  }
  const bl = st.bloom ?? C3.kit.lens?.bloom ?? 0.5;
  if (bl > 0) {  // highlights only (crush the darks), blurred, screened back on
    const b = lensBuf('bloom', w, h), g = b.getContext('2d');
    g.clearRect(0, 0, w, h); g.filter = 'brightness(0.6) contrast(4) blur(7px)';  // ~0.65 threshold: only real highlights glow g.drawImage(src, 0, 0, w, h); g.filter = 'none';
    ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.45 * bl; ctx.drawImage(b, 0, 0, cw, ch);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function initPost() { initGrain(17, 40); }
function drawPost(ctx, t) {
  drawGrain(ctx, t, 0.035);
  vignette(ctx, 0.45);
}

window.reviewTimes = () => C3.shots.flatMap((sc) => [sc.T.at + 0.4, (sc.T.at + sc.T.end) / 2 + 0.5]).map((t) => +Math.min(t, DURATION - 0.1).toFixed(2));
