// Cinema3D kit "tattoo": why tattoos never fade. Four worlds, one per mode:
//   arm    a tattooed forearm (skin shader with pores + a heart-and-banner tattoo that can fade)
//   block  a wet skin cross-section (epidermis, dermis, fat, vessels, hairs), a chrome needle cluster stabbing ink into
//          the dermis, and the top layer flaking off
//   micro  inside the dermis: collagen fibres, drifting debris, glossy black ink clumps and translucent macrophages
//          whose membranes reach out, swallow ink, die, pop and hand it on (capture-release-recapture)
//   lymph  ink drifting down a lymph vessel into a node that darkens
// Shots are pure functions of time; cells and ink are positioned from the shot state in apply().
'use strict';

(() => {
  const O = C3.obj;
  const NCELL = 2, NINK = 12, CELL_R = 1.35;
  const INK = 0x06070c;

  // ---------- small helpers ----------
  const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
  const wob = (x, y, z, t, s) => Math.sin(x * 1.7 + y * 0.9 + t * 1.1 + s) * 0.5 + Math.sin(y * 2.3 - z * 1.3 + t * 0.8 + s * 2) * 0.3 + Math.sin(z * 3.1 + x * 1.9 - t * 1.3 + s * 3) * 0.2;
  const ruffle = (x, y, z, t, s) => Math.sin(x * 7.3 + t * 2.1 + s) * Math.sin(y * 6.1 - t * 1.7) * Math.sin(z * 6.7 + s * 0.5 + t * 1.3);

  function fresnelMat(color, power = 2.4, k = 1.2) {  // additive rim glow: bright where the surface turns away
    return new THREE.ShaderMaterial({
      uniforms: { c: { value: new THREE.Color(color) }, p: { value: power }, k: { value: k }, a: { value: 1 } },
      vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform vec3 c; uniform float p, k, a; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), p); gl_FragColor = vec4(c * f * k * a, 1.0); }',
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    });
  }
  function dotTexture() {
    return canvasTexture(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  }
  function lumpy(geo, amp, seed, freq = 2.2) {  // static organic displacement of a sphere-like geometry
    const p = geo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = v.clone().normalize(); v.multiplyScalar(1 + amp * wob(n.x * freq, n.y * freq, n.z * freq, 0, seed)); p.setXYZ(i, v.x, v.y, v.z); }
    geo.computeVertexNormals(); return geo;
  }

  // ---------- arm ----------
  function drawTattoo(g, w, h) {
    // design space: a = screen-right (along the arm), b = screen-down (around the arm). Along-arm texels are 1.43x
    // longer than around-arm texels on this lathe, so the along-arm axis is drawn compressed.
    g.setTransform(0, -0.52 * ARM_FLIP, ARM_FLIP2, 0, w * 0.5, h * 0.5);
    const S = 1.25;
    g.scale(S, S);
    g.lineJoin = 'round'; g.lineCap = 'round';
    // heart
    const heart = () => { g.beginPath(); g.moveTo(0, 170); g.bezierCurveTo(-60, 110, -230, 40, -230, -70); g.bezierCurveTo(-230, -170, -110, -210, 0, -110); g.bezierCurveTo(110, -210, 230, -170, 230, -70); g.bezierCurveTo(230, 40, 60, 110, 0, 170); g.closePath(); };
    heart(); g.fillStyle = '#b3121f'; g.fill();
    g.save(); heart(); g.clip(); const gr = g.createLinearGradient(-200, -200, 150, 160); gr.addColorStop(0, 'rgba(255,90,80,0.55)'); gr.addColorStop(0.5, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(40,0,0,0.6)'); g.fillStyle = gr; g.fillRect(-260, -240, 520, 440); g.restore();
    heart(); g.lineWidth = 22; g.strokeStyle = '#0b0b10'; g.stroke();
    g.lineWidth = 12; g.strokeStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.arc(-120, -95, 55, Math.PI * 1.05, Math.PI * 1.45); g.stroke();
    // banner
    g.beginPath(); g.moveTo(-300, -10); g.quadraticCurveTo(0, -60, 300, -10); g.lineTo(300, 70); g.quadraticCurveTo(0, 20, -300, 70); g.closePath();
    g.fillStyle = '#f2dcc0'; g.fill(); g.lineWidth = 16; g.strokeStyle = '#0b0b10'; g.stroke();
    for (const s of [-1, 1]) {  // folded tails
      g.beginPath(); g.moveTo(s * 300, -10); g.lineTo(s * 370, -30); g.lineTo(s * 340, 30); g.lineTo(s * 370, 95); g.lineTo(s * 300, 70); g.closePath(); g.fillStyle = '#d9bfa0'; g.fill(); g.stroke();
    }
    g.font = "900 92px 'Archivo Black'"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#0b0b10'; g.fillText('MOM', 0, 22);
    // stars
    for (const [x, y, r] of [[-330, -170, 34], [330, -160, 28], [0, -265, 24]]) {
      g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath();
      g.fillStyle = '#0b0b10'; g.fill();
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
  let ARM_FLIP = -1, ARM_FLIP2 = -1;
  const ARM_ROT = Math.PI + 0.3;  // spins the arm about its own axis so the tattoo faces the camera

  function skinTexture(seed, base = [214, 152, 122]) {
    return canvasTexture(1024, 1024, (g, w, h) => {
      g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, w, h);
      const r = rng(seed);
      for (let i = 0; i < 900; i++) {  // mottling
        const x = r() * w, y = r() * h, rad = 20 + r() * 90, a = 0.04 + r() * 0.05;
        const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, r() < 0.5 ? `rgba(170,80,70,${a})` : `rgba(240,200,170,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
      for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(90,40,30,${0.12 + r() * 0.2})`; g.beginPath(); g.arc(r() * w, r() * h, 0.6 + r() * 1.3, 0, TAU); g.fill(); }  // pores
      g.strokeStyle = 'rgba(120,60,50,0.10)'; g.lineWidth = 1.2;  // fine crease lines
      for (let i = 0; i < 500; i++) { const x = r() * w, y = r() * h, a = (r() < 0.5 ? 0.3 : -0.4) + r() * 0.3, L = 20 + r() * 60; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }
    });
  }
  function bumpTexture(seed) {
    return canvasTexture(1024, 1024, (g, w, h) => {
      g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); const r = rng(seed);
      for (let i = 0; i < 14000; i++) { g.fillStyle = `rgba(0,0,0,${0.25 + r() * 0.35})`; g.beginPath(); g.arc(r() * w, r() * h, 0.7 + r() * 1.6, 0, TAU); g.fill(); }
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1.5;
      for (let i = 0; i < 1400; i++) { const x = r() * w, y = r() * h, a = (r() < 0.5 ? 0.3 : -0.4) + r() * 0.3, L = 15 + r() * 50; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }
    }, false);
  }

  function buildArm(scene) {
    O.arm = new THREE.Group();
    const pts = [], N = 60;
    for (let i = 0; i <= N; i++) { const u = i / N, y = lerp(-6, 6, u); pts.push(new THREE.Vector2(1.18 - 0.38 * smooth(u) + 0.05 * Math.sin(u * 7), y)); }
    const geo = new THREE.LatheGeometry(pts, 160);
    const skinTx = skinTexture(5); skinTx.wrapS = skinTx.wrapT = THREE.RepeatWrapping; skinTx.repeat.set(2, 3);
    const bump = bumpTexture(6); bump.wrapS = bump.wrapT = THREE.RepeatWrapping; bump.repeat.set(2, 3);
    const skin = new THREE.MeshPhysicalMaterial({ map: skinTx, roughness: 0.62, sheen: 1, sheenColor: new THREE.Color(0xff8a6a), sheenRoughness: 0.5, clearcoat: 0.15, clearcoatRoughness: 0.6, emissive: 0x3a0800, emissiveIntensity: 0.25 });
    const arm = new THREE.Mesh(geo, skin);
    O.tatTex = canvasTexture(2048, 2048, drawTattoo);
    O.tatMat = new THREE.MeshPhysicalMaterial({ map: O.tatTex, transparent: true, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });
    const tat = new THREE.Mesh(geo, O.tatMat);
    O.armSpin = new THREE.Group(); O.armSpin.add(arm, tat); O.armSpin.rotation.y = ARM_ROT;
    const lay = new THREE.Group(); lay.rotation.z = Math.PI / 2; lay.add(O.armSpin);
    O.arm.add(lay);
    scene.add(O.arm);
  }

  // ---------- skin block ----------
  const BW = 6, BH = 3.6, BD = 4, EPI = 0.35, DERM = 2.2;   // block width/height/depth, epidermis and dermis bottoms (depth below the top)
  function sectionTexture(seed, wUnits) {
    const ppu = 200, w = Math.round(wUnits * ppu), h = Math.round(BH * ppu);
    return canvasTexture(w, h, (g) => {
      const r = rng(seed), ye = EPI * ppu, yd = DERM * ppu;
      const ridge = (x) => ye + 10 * Math.sin(x / 38 + seed) + 6 * Math.sin(x / 17 + seed * 2);
      // fat
      g.fillStyle = '#e9b44a'; g.fillRect(0, yd - 20, w, h - yd + 20);
      for (let i = 0; i < w * (h - yd) / 900; i++) {
        const x = r() * w, y = yd + r() * (h - yd), rad = 14 + r() * 22;
        const gr = g.createRadialGradient(x - rad * 0.3, y - rad * 0.3, 1, x, y, rad); gr.addColorStop(0, '#fff2a8'); gr.addColorStop(0.6, '#f0bf4c'); gr.addColorStop(1, '#c98a2a');
        g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill(); g.strokeStyle = 'rgba(200,110,90,0.7)'; g.lineWidth = 2; g.stroke();
      }
      // dermis with collagen strokes
      g.beginPath(); g.moveTo(0, 0); for (let x = 0; x <= w; x += 4) g.lineTo(x, ridge(x)); g.lineTo(w, yd + 8 * Math.sin(w / 50)); for (let x = w; x >= 0; x -= 8) g.lineTo(x, yd + 10 * Math.sin(x / 50 + seed)); g.closePath();
      const dg = g.createLinearGradient(0, ye, 0, yd); dg.addColorStop(0, '#e48a8a'); dg.addColorStop(1, '#b8525e'); g.fillStyle = dg; g.fill();
      for (let i = 0; i < w * 0.9; i++) {
        const x = r() * w, y = ye + 20 + r() * (yd - ye - 30), L = 30 + r() * 70, a = (r() - 0.5) * 0.6;
        g.strokeStyle = r() < 0.6 ? 'rgba(255,214,214,0.28)' : 'rgba(150,40,60,0.25)'; g.lineWidth = 1.5 + r() * 2.5;
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + L * 0.5, y + (r() - 0.5) * 20, x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke();
      }
      for (let i = 0; i < w / 40; i++) { const x = r() * w, y = ye + 40 + r() * (yd - ye - 60); g.fillStyle = '#8e0f1f'; g.beginPath(); g.ellipse(x, y, 6 + r() * 6, 4 + r() * 3, r(), 0, TAU); g.fill(); }
      // epidermis: stacked cells, flattening towards the surface
      g.save(); g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); for (let x = w; x >= 0; x -= 4) g.lineTo(x, ridge(x)); g.closePath(); g.clip();
      const eg = g.createLinearGradient(0, 0, 0, ye + 16); eg.addColorStop(0, '#d8a585'); eg.addColorStop(0.25, '#f1c9b0'); eg.addColorStop(1, '#e7a99a'); g.fillStyle = eg; g.fillRect(0, 0, w, ye + 20);
      for (let y = 10; y < ye + 16; y += 9) for (let x = (y % 18) / 2; x < w; x += 16 + (y < 25 ? 10 : 0)) {
        g.strokeStyle = 'rgba(160,90,80,0.35)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(x, y, y < 25 ? 12 : 7, y < 25 ? 2.5 : 4, 0, 0, TAU); g.stroke();
        if (y > 25 && r() < 0.5) { g.fillStyle = 'rgba(120,60,90,0.4)'; g.beginPath(); g.arc(x, y, 1.6, 0, TAU); g.fill(); }
      }
      g.fillStyle = 'rgba(150,100,70,0.75)'; g.fillRect(0, 0, w, 6);
      g.restore();
      g.strokeStyle = 'rgba(120,40,50,0.6)'; g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= w; x += 4) g.lineTo(x, ridge(x)); g.stroke();
    });
  }

  function buildBlock(scene) {
    O.block = new THREE.Group();
    const wet = (map, extra = {}) => new THREE.MeshPhysicalMaterial({ map, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.18, sheen: 0.5, sheenColor: new THREE.Color(0xffb0a0), ...extra });
    const front = sectionTexture(3, BW), side = sectionTexture(9, BD);
    const topTx = skinTexture(12); topTx.wrapS = topTx.wrapT = THREE.RepeatWrapping; topTx.repeat.set(1.5, 1);
    const topBump = bumpTexture(13); topBump.wrapS = topBump.wrapT = THREE.RepeatWrapping; topBump.repeat.set(1.5, 1);
    const dark = new THREE.MeshStandardMaterial({ color: 0x2a0d10, roughness: 0.8 });
    const mats = [wet(side, { bumpMap: side, bumpScale: 0.8 }), dark, new THREE.MeshPhysicalMaterial({ map: topTx, bumpMap: topBump, bumpScale: 0.7, roughness: 0.5, sheen: 1, sheenColor: new THREE.Color(0xff8a6a), clearcoat: 0.3, clearcoatRoughness: 0.4 }), dark, wet(front, { bumpMap: front, bumpScale: 0.8 }), dark];
    const box = new THREE.Mesh(new THREE.BoxGeometry(BW, BH, BD), mats); box.position.y = -BH / 2; O.block.add(box);

    // fat globules bulging out of both cut faces
    const r = rng(77), fatGeo = new THREE.SphereGeometry(1, 20, 14);
    const fat = new THREE.InstancedMesh(fatGeo, new THREE.MeshPhysicalMaterial({ color: 0xf6c54e, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1, sheen: 1, sheenColor: new THREE.Color(0xfff0a0), emissive: 0x3a1a00, emissiveIntensity: 0.3 }), 160);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3();
    for (let i = 0; i < 160; i++) {
      const rad = 0.13 + r() * 0.12, y = -DERM - 0.2 - r() * (BH - DERM - 0.35);
      if (i < 100) p3.set(-BW / 2 + 0.15 + r() * (BW - 0.3), y, BD / 2 - rad * 0.45); else p3.set(BW / 2 - rad * 0.45, y, -BD / 2 + 0.15 + r() * (BD - 0.3));
      m4.compose(p3, q, s3.set(rad, rad * (0.85 + r() * 0.3), rad)); fat.setMatrixAt(i, m4);
    }
    O.block.add(fat);

    // blood vessels running along the front face, half embedded
    const vessel = (y0, col, seed) => {
      const pts = []; for (let i = 0; i <= 10; i++) pts.push(v3(-BW / 2 + i * BW / 10, y0 + 0.12 * Math.sin(i * 1.3 + seed), BD / 2 - 0.02));
      const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.085, 14), new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.25, clearcoat: 1, emissive: col, emissiveIntensity: 0.15 }));
      O.block.add(m);
    };
    vessel(-1.75, 0xb3122a, 1); vessel(-1.98, 0x5b2a7a, 4);

    // hairs
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x2b1a12, roughness: 0.5 });
    for (let i = 0; i < 14; i++) {
      const x = -2.6 + r() * 5.2, z = -1.7 + r() * 3.1, L = 0.8 + r() * 0.9;
      const pts = [v3(x, -0.9, z), v3(x, 0, z), v3(x + 0.15, L * 0.6, z + 0.05), v3(x + 0.35 + r() * 0.2, L, z + 0.1)];
      O.block.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.018, 6), hairMat));
    }

    // ink: a line of droplets in the dermis (stays) and a few in the epidermis (flakes away)
    const inkMat = new THREE.MeshPhysicalMaterial({ color: INK, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.6 });
    O.inkDeep = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), inkMat, 260); O.inkDeepBase = [];
    for (let i = 0; i < 260; i++) { const x = -2.5 + r() * 5.0; O.inkDeepBase.push({ x, p: v3(x, -0.55 - r() * 0.75, BD / 2 - 0.02 - r() * 0.5), s: 0.05 + r() * 0.07 }); }
    O.block.add(O.inkDeep);
    O.inkTop = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), inkMat, 60); O.inkTopBase = [];
    for (let i = 0; i < 60; i++) { const x = -2.5 + r() * 5.0; O.inkTopBase.push({ x, p: v3(x, -0.06 - r() * 0.22, BD / 2 - 0.02 - r() * 0.45), s: 0.035 + r() * 0.04, k: r() }); }
    O.block.add(O.inkTop);
    O.flakes = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 6), new THREE.MeshPhysicalMaterial({ color: 0xe9b89a, roughness: 0.6, sheen: 1, sheenColor: new THREE.Color(0xffd0b0) }), 120); O.flakeBase = [];
    for (let i = 0; i < 120; i++) O.flakeBase.push({ p: v3(-2.8 + r() * 5.6, 0.01, -1.8 + r() * 3.75), s: 0.1 + r() * 0.09, k: r(), rot: r() * TAU });
    O.block.add(O.flakes);

    // needle: chrome grip, five needles in a round liner
    O.needle = new THREE.Group();
    const chrome = new THREE.MeshPhysicalMaterial({ color: 0xe8edf5, metalness: 1, roughness: 0.12, clearcoat: 1 });
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 3.2, 40), chrome); grip.position.y = 3.6; O.needle.add(grip);
    const knurl = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 1.1, 40), new THREE.MeshPhysicalMaterial({ color: 0x1b1d22, metalness: 0.8, roughness: 0.35 })); knurl.position.y = 4.4; O.needle.add(knurl);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.22, 1.2, 32), chrome); tube.position.y = 1.5; O.needle.add(tube);
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * TAU, x = Math.cos(a) * 0.045, z = Math.sin(a) * 0.045;
      const n = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.3, 10), chrome); n.position.set(x, 0.75, z); O.needle.add(n);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.14, 10), chrome); tip.rotation.x = Math.PI; tip.position.set(x, 0.05, z); O.needle.add(tip);
    }
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 14), inkMat); drop.position.y = 0.16; drop.scale.set(1, 1.6, 1); O.needle.add(drop);
    O.block.add(O.needle);
    scene.add(O.block);
  }

  // ---------- micro world: fibres, debris, ink clumps, macrophages ----------
  function fibreTexture() {
    return canvasTexture(64, 256, (g, w, h) => { g.fillStyle = '#f2c2bc'; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { g.fillStyle = i % 2 ? 'rgba(255,240,236,0.5)' : 'rgba(190,110,110,0.35)'; g.fillRect(0, (i / 60) * h, w, 1 + (i % 3)); } });
  }
  function buildMicro(scene) {
    O.env = new THREE.Group();
    const r = rng(31), ftx = fibreTexture(); ftx.wrapS = ftx.wrapT = THREE.RepeatWrapping; ftx.repeat.set(30, 1);
    const fmat = new THREE.MeshPhysicalMaterial({ map: ftx, color: 0xe0a09c, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.3, sheen: 1, sheenColor: new THREE.Color(0xffe0e0), emissive: 0x2a0306, emissiveIntensity: 0.2 });
    let made = 0;
    for (let tries = 0; made < 28 && tries < 900; tries++) {
      const y0 = (r() - 0.5) * 20, z0 = -18 + r() * 13, a = (r() - 0.5) * 1.2, pts = [];
      for (let i = 0; i <= 6; i++) { const s = -16 + i * 32 / 6; pts.push(v3(s * Math.cos(a), y0 + s * Math.sin(a) + (r() - 0.5) * 1.8, z0 + (r() - 0.5) * 3)); }
      if (pts.some((p) => p.z > -3.5)) continue;  // keep the stage clear
      O.env.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.12 + r() * 0.22, 12), fmat)); made++;
    }
    const n = 700, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) pos.set([(r() - 0.5) * 30, (r() - 0.5) * 30, -14 + r() * 24], i * 3);
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    O.debris = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.09, map: dotTexture(), color: 0xffc8c0, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }));
    O.env.add(O.debris);
    // a capillary in the back with red blood cells
    const cap = new THREE.CatmullRomCurve3([v3(-18, 7, -9), v3(-6, 4.5, -8), v3(4, 6.5, -10), v3(18, 5, -9)]);
    O.env.add(new THREE.Mesh(new THREE.TubeGeometry(cap, 120, 0.9, 24), new THREE.MeshPhysicalMaterial({ color: 0xff9a9a, transparent: true, opacity: 0.25, roughness: 0.2, clearcoat: 1, depthWrite: false })));
    O.cap = cap;
    const rbcGeo = new THREE.TorusGeometry(0.3, 0.17, 12, 24);
    O.rbc = new THREE.InstancedMesh(rbcGeo, new THREE.MeshPhysicalMaterial({ color: 0xc4101c, roughness: 0.3, clearcoat: 1, emissive: 0x400005, emissiveIntensity: 0.5 }), 26);
    O.env.add(O.rbc);
    scene.add(O.env);

    // ink clumps (glossy black, irregular)
    O.inkMat = new THREE.MeshPhysicalMaterial({ color: INK, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.8, emissive: 0xff1020, emissiveIntensity: 0 });
    O.inks = [];
    for (let k = 0; k < NINK; k++) {
      const g = new THREE.Group(), rr = rng(100 + k);
      for (let j = 0; j < 5; j++) { const s = 0.09 + rr() * 0.09; const m = new THREE.Mesh(lumpy(new THREE.IcosahedronGeometry(s, 3), 0.25, k * 7 + j, 3), O.inkMat); m.position.set((rr() - 0.5) * 0.22, (rr() - 0.5) * 0.22, (rr() - 0.5) * 0.22); g.add(m); }
      g.visible = false; scene.add(g); O.inks.push(g);
    }

    // macrophages
    O.cells = [];
    for (let c = 0; c < NCELL; c++) {
      const geo = new THREE.SphereGeometry(CELL_R, 110, 80), base = geo.attributes.position.array.slice();
      const mem = new THREE.MeshPhysicalMaterial({ color: 0xe2b3ef, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 1, sheenColor: new THREE.Color(0xffd2f6), transparent: true, opacity: 0.3, depthWrite: false, emissive: 0x2c0a40, emissiveIntensity: 0.35 });
      const inner = new THREE.MeshPhysicalMaterial({ color: 0x8a3fa3, roughness: 0.6, transparent: true, opacity: 0.22, side: THREE.BackSide, depthWrite: false });
      const rim = fresnelMat(0xffc6f4, 2.6, 1.1);
      const g = new THREE.Group();
      const mIn = new THREE.Mesh(geo, inner); mIn.renderOrder = 1;
      const mMem = new THREE.Mesh(geo, mem); mMem.renderOrder = 2;
      const mRim = new THREE.Mesh(geo, rim); mRim.renderOrder = 3;
      const nuc = new THREE.Mesh(lumpy(new THREE.SphereGeometry(CELL_R * 0.36, 48, 32), 0.15, 9 + c, 2.5), new THREE.MeshPhysicalMaterial({ color: 0x5a2a8a, roughness: 0.35, clearcoat: 0.8, emissive: 0x1c0630, emissiveIntensity: 0.5 }));
      nuc.position.set(-0.35, 0.2, -0.3); nuc.scale.set(1.25, 0.85, 1);
      const rr = rng(200 + c), gran = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshPhysicalMaterial({ color: 0xffa070, roughness: 0.3, clearcoat: 1, emissive: 0xff5a20, emissiveIntensity: 0.2, toneMapped: false }), 28);
      const granBase = [];
      for (let i = 0; i < 28; i++) { const d = v3(rr() - 0.5, rr() - 0.5, rr() - 0.5).normalize().multiplyScalar(CELL_R * (0.35 + rr() * 0.4)); granBase.push({ p: d, s: 0.035 + rr() * 0.035, ph: rr() * TAU }); }
      const bits = new Float32Array(400 * 3), dirs = [];
      for (let i = 0; i < 400; i++) dirs.push(v3(rr() - 0.5, rr() - 0.5, rr() - 0.5).normalize().multiplyScalar(0.8 + rr() * 0.4));
      const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(bits, 3));
      const burst = new THREE.Points(bg, new THREE.PointsMaterial({ size: 0.07, map: dotTexture(), color: 0xf0c0ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      g.add(nuc, gran, mIn, mMem, mRim, burst); g.visible = false; scene.add(g);
      O.cells.push({ g, geo, base, mem, inner, rim, nuc, gran, granBase, burst, dirs, seed: c * 3.1 + 1 });
    }
  }

  // ---------- lymph node ----------
  function buildLymph(scene) {
    O.lymph = new THREE.Group();
    O.lyCurve = new THREE.CatmullRomCurve3([v3(-10, 9, -4), v3(-6, 5.5, -2), v3(-3, 2.6, -0.6), v3(-0.9, 0.6, 0)]);
    const vmat = new THREE.MeshPhysicalMaterial({ color: 0xfff0b8, transparent: true, opacity: 0.28, roughness: 0.15, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide });
    O.lymph.add(new THREE.Mesh(new THREE.TubeGeometry(O.lyCurve, 120, 0.42, 24), vmat));
    const vr = new THREE.Mesh(new THREE.TubeGeometry(O.lyCurve, 120, 0.42, 24), fresnelMat(0xfff2c8, 2.0, 0.9)); vr.renderOrder = 3; O.lymph.add(vr);
    const out = new THREE.CatmullRomCurve3([v3(3.2, -2.2, -0.2), v3(5.5, -4.5, -1), v3(9, -6, -3)]);
    O.lymph.add(new THREE.Mesh(new THREE.TubeGeometry(out, 60, 0.35, 20), vmat));
    const geo = new THREE.SphereGeometry(1, 120, 90), p = geo.attributes.position, v = new THREE.Vector3(), hil = v3(-1, 0.55, 0.15).normalize();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const d = 1 + 0.07 * wob(v.x * 3, v.y * 3, v.z * 3, 0, 4) + 0.03 * wob(v.x * 9, v.y * 9, v.z * 9, 0, 8) - 0.35 * Math.pow(Math.max(0, v.dot(hil) - 0.55) / 0.45, 1.5);
      v.multiplyScalar(d); p.setXYZ(i, v.x * 2.6, v.y * 1.75, v.z * 1.55);
    }
    geo.computeVertexNormals();
    O.nodeMat = new THREE.MeshPhysicalMaterial({ color: 0xd9a08c, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.2, sheen: 1, sheenColor: new THREE.Color(0xffd0c0), emissive: 0x200404, emissiveIntensity: 0.3 });
    O.node = new THREE.Mesh(geo, O.nodeMat); O.node.position.set(1.3, -0.8, 0); O.node.rotation.z = -0.5; O.lymph.add(O.node);
    O.lyInk = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshPhysicalMaterial({ color: INK, roughness: 0.15, clearcoat: 1, envMapIntensity: 1.8 }), 140);
    O.lymph.add(O.lyInk);
    O.specks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshPhysicalMaterial({ color: 0x0a0b14, roughness: 0.3, clearcoat: 1 }), 500); O.speckBase = [];
    { const r = rng(66), m4 = new THREE.Matrix4(); const ray = new THREE.Raycaster(); O.node.updateMatrixWorld(true);
      for (let i = 0; i < 500; i++) { const d = v3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(); ray.set(O.node.position.clone().add(d.clone().multiplyScalar(6)), d.clone().negate()); const hit = ray.intersectObject(O.node)[0]; O.speckBase.push({ p: hit ? hit.point.clone().sub(O.lymph.position) : O.node.position.clone(), s: 0.06 + r() * 0.08, k: r() }); m4.makeScale(0, 0, 0); O.specks.setMatrixAt(i, m4); } }
    O.lymph.add(O.specks);
    scene.add(O.lymph);
  }

  function build(C3) {
    const { scene } = C3;
    O.key = new THREE.DirectionalLight(0xfff0e4, 2.4); O.key.position.set(5, 8, 7); scene.add(O.key);
    O.rimL = new THREE.DirectionalLight(0x7fd8ff, 2.2); O.rimL.position.set(-7, 3, -8); scene.add(O.rimL);
    O.fillL = new THREE.DirectionalLight(0xff9a8a, 0.7); O.fillL.position.set(-5, -3, 5); scene.add(O.fillL);
    scene.add(new THREE.HemisphereLight(0xffe2dc, 0x200608, 0.35));
    O.fogMicro = new THREE.FogExp2(0x2e080d, 0.07);
    O.bgMicro = new THREE.Color(0x1c0408);
    buildArm(scene); buildBlock(scene); buildMicro(scene); buildLymph(scene);
  }

  // ---------- choreography helpers ----------
  const P = (pos, look, fov = 38) => ({ pos, look, fov });
  const cam = (a, b, u) => camPath(a, b, u);
  const OFFS = [v3(0.35, 0.2, 0.3), v3(-0.25, -0.35, 0.35), v3(0.15, -0.1, -0.45), v3(-0.4, 0.3, 0.1), v3(0.45, -0.3, -0.1), v3(0, 0.45, -0.2)];

  // one engulf: the ink travels from `from` into the cell; the membrane reaches out to it on the way
  function engulf(cellPos, from, slot, t0, dur, t) {
    const u = prog(t, t0, t0 + dur, ease.inOut), inside = cellPos.clone().add(OFFS[slot % OFFS.length].clone().multiplyScalar(CELL_R));
    const pos = from.clone().lerp(inside, u), d = pos.clone().sub(cellPos), dist = d.length();
    const reach = u > 0 && u < 1 ? clamp((dist / CELL_R - 0.82) * 1.1, 0, 1.2) * (1 - smooth((u - 0.8) / 0.2)) : 0;
    const pre = prog(t, t0 - 0.6, t0, ease.out) * (u === 0 ? 0.35 : 0);  // a bulge starts before the ink arrives
    return { pos, pod: { dir: d.normalize(), amt: Math.max(reach, pre * clamp(dist / CELL_R - 1, 0, 1.5)) } };
  }

  function microBase(extra) { return { mode: 'micro', cells: [], inks: [], ...extra }; }

  // ---------- shots ----------
  const shots = {
    hook: (sc, t, u) => {
      const at = sc.T.gulp ?? sc.T.at + 1.2, st = microBase({ dof: 0.5, focusR: 0.42, bloom: 0.55 }), c = v3(0, 0, 0);
      const e = engulf(c, v3(2.4, 1.0, 0.9).add(v3(-0.25, 0, 0).multiplyScalar(t - sc.T.at)), 2, at - 0.9, 1.3, t);
      st.cells.push({ i: 0, pos: c, pods: [e.pod], spin: t * 0.15 });
      st.inks.push({ i: 0, pos: c.clone().add(OFFS[0].clone().multiplyScalar(CELL_R)) }, { i: 1, pos: c.clone().add(OFFS[1].clone().multiplyScalar(CELL_R)) }, { i: 2, pos: e.pos });
      st.cam = cam(P(v3(1.4, 0.6, 8.6), v3(0.4, 0.2, 0), 36), P(v3(0.9, 0.4, 6.2), v3(0.5, 0.25, 0), 36), ease.out(u));
      st.focus = v3(0.8, 0.3, 0.4); return st;
    },
    arm: (sc, t, u) => {
      const f = sc.T.fade ?? sc.T.at + 1.4, dip = prog(t, f - 0.1, f + 0.5, ease.inOut) * (1 - prog(t, f + 0.75, f + 1.15, ease.out));
      return { mode: 'arm', ink: 1 - 0.85 * dip, cam: cam(P(v3(-2.6, 1.6, 9.0), v3(0.2, 0.2, 0), 34), P(v3(-0.6, 1.2, 6.8), v3(0.25, 0.25, 0), 34), ease.inOut(u)), dof: 0.35, focus: v3(0, 0, 1), focusR: 0.5, bloom: 0.25 };
    },
    needle: (sc, t, u) => ({
      mode: 'block', needleX: lerp(-0.9, 2.0, u), stab: t, deep: lerp(-0.9, 2.0, u), top: 1, flake: 0,
      cam: cam(P(v3(3.6, 1.4, 8.4), v3(0, -0.1, 1.6), 36), P(v3(1.8, 0.8, 6.8), v3(0.4, -0.3, 1.8), 36), ease.inOut(u)), dof: 0.4, focus: v3(lerp(-0.9, 2.0, u), -0.6, 2), focusR: 0.5, bloom: 0.35,
    }),
    layers: (sc, t, u) => {
      const fl = prog(t, (sc.T.flake ?? sc.T.end - 1) - 0.4, (sc.T.flake ?? sc.T.end - 1) + 1.4, ease.out);
      return { mode: 'block', needleX: null, deep: 9, top: 1, flake: fl,
        cam: cam(P(v3(-2.8, 0.2, 8.6), v3(0, -1.2, 1.5), 38), P(v3(1.8, 0.9, 7.6), v3(0, -0.9, 1.5), 38), ease.inOut(u)), dof: 0.15, focus: v3(0, -0.8, 2), focusR: 0.7, bloom: 0.3 };
    },
    invader: (sc, t, u) => {
      const T = sc.T, st = microBase({ dof: 0.5, focusR: 0.45, bloom: 0.55 });
      st.alarm = prog(t, T.invader - 0.2, T.invader + 0.3) * (1 - prog(t, T.guard + 0.3, T.guard + 1.2));
      const A0 = v3(-5.5, -0.4, -0.5), A1 = v3(-0.6, -0.1, 0), cA = A0.clone().lerp(A1, prog(t, T.guard - 0.6, T.swallow + 0.2, ease.out));
      const B0 = v3(7, 2.4, -4), B1 = v3(3.0, 1.6, -3.2), cB = B0.clone().lerp(B1, prog(t, T.guard - 0.2, T.swallow + 0.6, ease.out));
      const free = [v3(1.0, 0.3, 0.4), v3(1.9, -0.9, -0.4), v3(0.6, -1.4, 0.7), v3(4.3, 0.8, -3.0), v3(-1.6, 1.8, -1.2), v3(2.6, 2.3, -2.4)];
      const drift = (p, k) => p.clone().add(v3(Math.sin(t * 0.7 + k) * 0.12, Math.cos(t * 0.6 + k * 2) * 0.12, 0));
      const eA = [engulf(cA, drift(free[0], 0), 0, T.swallow - 0.35, 1.1, t), engulf(cA, drift(free[1], 1), 1, T.swallow + 0.25, 1.1, t), engulf(cA, drift(free[2], 2), 2, T.big + 0.6, 1.1, t)];
      const eB = [engulf(cB, drift(free[3], 3), 0, T.swallow + 0.1, 1.2, t), engulf(cB, drift(free[5], 5), 1, T.big - 0.2, 1.2, t)];
      st.cells.push({ i: 0, pos: cA, pods: eA.map((e) => e.pod).concat(t < T.swallow - 0.3 ? [{ dir: v3(1, 0.1, 0.1).normalize(), amt: 0.35 * prog(t, T.guard - 0.6, T.guard + 0.4) }] : []), spin: t * 0.12, digest: prog(t, T.big - 0.3, T.big + 0.6) * (1 - prog(t, T.hold + 0.2, T.hold + 1.0)) });
      st.cells.push({ i: 1, pos: cB, pods: eB.map((e) => e.pod), spin: -t * 0.1 });
      eA.forEach((e, k) => st.inks.push({ i: k, pos: e.pos })); eB.forEach((e, k) => st.inks.push({ i: 3 + k, pos: e.pos })); st.inks.push({ i: 5, pos: drift(free[4], 4) });
      // camera: fly-through, then the cell arrives, then inside the cell, then a slow orbit as it holds on
      if (t < T.guard) st.cam = cam(P(v3(3.5, 1.2, 9), v3(1.2, 0, 0), 38), P(v3(2.0, 0.4, 5.2), v3(1.1, -0.2, 0), 38), ease.inOut(inv(T.at, T.guard, t)));
      else if (t < T.big - 0.05) st.cam = cam(P(v3(0.5, 0.6, 7.4), v3(0, 0, 0), 38), P(v3(0.3, 0.4, 6.2), v3(0.1, 0, 0), 38), ease.out(inv(T.guard, T.big, t)));
      else if (t < T.hold - 0.05) { st.cam = cam(P(cA.clone().add(v3(0.9, 0.5, 4.4)), cA.clone().add(v3(0.3, 0.1, 0.2)), 30), P(cA.clone().add(v3(0.6, 0.4, 3.7)), cA.clone().add(v3(0.3, 0.1, 0.2)), 30), ease.inOut(inv(T.big, T.hold, t))); st.focus = cA.clone().add(v3(0.35, 0.15, 0.35)); st.focusR = 0.5; }
      else { const a = (t - T.hold) * 0.25; st.cam = { pos: cA.clone().add(v3(Math.sin(a) * 5.4, 0.8, Math.cos(a) * 5.4)), look: cA.clone(), fov: 36 }; }
      st.focus = st.focus || (t < T.guard ? v3(1.1, -0.2, 0.2) : cA.clone().add(v3(0.4, 0, 0.6)));
      return st;
    },
    recycle: (sc, t, u) => {
      const T = sc.T, st = microBase({ dof: 0.45, focusR: 0.5, bloom: 0.6 });
      const gens = recycleGens(T);
      for (let o = 0; o < NCELL; o++) {
        const g = gens.filter((gg) => gg.obj === o && gg.arrive0 <= t).pop();
        if (!g || t > g.spit + 0.9) continue;
        st.cells.push({ i: o, pos: genPos(g, t), pods: [], spin: t * 0.12 * (o ? -1 : 1), die: prog(t, g.die, g.spit, ease.inOut), pop: prog(t, g.spit, g.spit + 0.7, ease.out), gen: g.n });
      }
      for (let k = 0; k < 3; k++) {  // each ink clump: inside its current holder, flying free, or being swallowed by the next one
        const hold = gens.filter((g) => g.eat0 + k * g.stagger <= t).pop() || gens[0];
        const next = gens[hold.n + 1];
        const cell = st.cells.find((c) => c.gen === hold.n);
        let pos;
        if (t < hold.spit) {
          const from = hold.n ? freePos(gens[hold.n - 1], k) : null;
          if (from) { const e = engulf(genPos(hold, t), from, k, hold.eat0 + k * hold.stagger, hold.eatDur, t); pos = e.pos; if (cell) cell.pods.push(e.pod); }
          else pos = genPos(hold, t).add(OFFS[k].clone().multiplyScalar(CELL_R));
        } else {
          const inside = genPos(hold, hold.spit).add(OFFS[k].clone().multiplyScalar(CELL_R));
          pos = inside.lerp(freePos(hold, k), prog(t, hold.spit, hold.spit + 0.8, ease.out));
          if (next && t > hold.spit + 0.8) pos.add(v3(Math.sin(t * 1.3 + k) * 0.06, Math.cos(t + k) * 0.06, 0));
        }
        st.inks.push({ i: k, pos });
      }
      st.gen = gens.filter((g) => g.eat0 <= t).pop()?.n ?? 0;
      const fastPart = t > T.again;
      st.cam = fastPart ? cam(P(v3(0.6, 1.8, 9.4), v3(0.2, 0, 0), 38), P(v3(0.3, 1.2, 8.0), v3(0.2, 0, 0), 38), ease.inOut(inv(T.again, T.end, t)))
        : cam(P(v3(1.8, 0.8, 7.0), v3(0.3, 0, 0), 37), P(v3(0.6, 0.5, 6.4), v3(0.4, 0, 0), 37), ease.inOut(inv(T.at, T.again, t)));
      st.focus = v3(0.3, 0, 0.5);
      return st;
    },
    lymph: (sc, t, u) => ({
      mode: 'lymph', flow: t, dye: prog(t, sc.T.dyes - 0.1, sc.T.dyes + 1.6, ease.inOut), dof: 0.35, bloom: 0.5,
      cam: cam(P(v3(-1.5, 6.0, 7.0), v3(-4.0, 3.6, -1.0), 40), P(v3(0.8, 0.8, 9.8), v3(0.8, -0.4, 0), 40), ease.inOut(prog(t, sc.T.at, sc.T.dyes + 0.4, ease.lin))),
      focus: t < sc.T.dyes ? v3(-3, 2.6, -0.6) : v3(1.3, -0.8, 1.0), focusR: 0.55,
    }),
    end: (sc, t, u) => {
      const g = sc.T.gulp ?? sc.T.end - 1.5;
      if (t < g + 0.25) {
        const dive = prog(t, g - 0.45, g + 0.25, ease.in);
        const base = cam(P(v3(2.4, 1.6, 7.4), v3(0, 0, 0), 34), P(v3(0.6, 0.6, 5.2), v3(0.1, 0, 0), 34), ease.inOut(inv(sc.T.at, g - 0.45, t)));
        const into = { pos: v3(0.05, 0.1, 1.35), look: v3(0, 0, 0), fov: 26 };
        return { mode: 'arm', ink: 1, cam: camPath(base, into, dive), dof: 0.35 + dive * 0.4, focus: v3(0, 0, 1), focusR: 0.5, bloom: 0.25, flash: dive };
      }
      const hk = shots.hook({ T: { at: g + 0.25, gulp: g + 1.4, end: sc.T.end } }, t, inv(g + 0.25, sc.T.end, t));  // back inside: the loop
      hk.flash = 1 - prog(t, g + 0.25, g + 0.7, ease.out); return hk;
    },
  };

  function recycleGens(T) {
    const gl = [];
    // gen 0 holds ink from the start; each later gen arrives as the previous one dies, swallows the 3 clumps, then dies
    gl.push({ n: 0, obj: 0, arrive0: -1e9, arrive1: -1e9, from: v3(0, 0, 0), home: v3(0, 0, 0), eat0: -1e9, eatDur: 1, stagger: 0, die: T.dies - 0.1, spit: T.spits - 0.05 });
    gl.push({ n: 1, obj: 1, arrive0: T.spits - 0.4, arrive1: T.fresh + 0.1, from: v3(7, -0.6, -1.5), home: v3(0.5, -0.1, 0), eat0: T.fresh - 0.1, eatDur: 0.9, stagger: 0.32, die: T.again + 0.05, spit: T.again + 0.45 });
    gl.push({ n: 2, obj: 0, arrive0: T.again + 0.2, arrive1: T.again + 0.75, from: v3(-7, 0.8, -1.5), home: v3(-0.2, 0.2, 0), eat0: T.again + 0.6, eatDur: 0.55, stagger: 0.15, die: T.again + 1.55, spit: T.again + 1.85 });
    gl.push({ n: 3, obj: 1, arrive0: T.again + 1.6, arrive1: T.again + 2.1, from: v3(7, 1.2, -1.5), home: v3(0.3, -0.2, 0), eat0: T.again + 1.95, eatDur: 0.5, stagger: 0.12, die: 1e9, spit: 1e9 });
    return gl;
  }
  const genPos = (g, t) => g.from.clone().lerp(g.home, prog(t, g.arrive0, g.arrive1, ease.out));
  const FREE = [v3(2.0, 0.9, 0.5), v3(-1.6, -1.2, 0.8), v3(0.4, -0.4, -2.2)];
  const freePos = (g, k) => g.home.clone().add(FREE[k].clone().applyAxisAngle(v3(0, 1, 0), g.n * 1.1));

  // ---------- apply ----------
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), S3 = new THREE.Vector3(), V = new THREE.Vector3(), E = new THREE.Euler();

  function deformCell(c, t, pods, die, pop) {
    const p = c.geo.attributes.position, b = c.base, inv = c.g.quaternion.clone().invert();
    const lp = pods.filter((d) => d.amt > 0.001).map((d) => ({ dir: d.dir.clone().applyQuaternion(inv), amt: d.amt }));
    const wa = 0.06 + 0.22 * die, ra = 0.018 * (1 - die) + 0.05 * die;
    for (let i = 0; i < p.count; i++) {
      const x = b[i * 3] / CELL_R, y = b[i * 3 + 1] / CELL_R, z = b[i * 3 + 2] / CELL_R;
      let d = 1 + wa * wob(x * 1.6, y * 1.6, z * 1.6, t * (1 + die * 2), c.seed) + ra * ruffle(x, y, z, t, c.seed);
      for (const pd of lp) { const k = x * pd.dir.x + y * pd.dir.y + z * pd.dir.z; if (k > 0.55) d += pd.amt * Math.pow((k - 0.55) / 0.45, 2.2); }
      d *= 1 - 0.18 * die + 0.25 * pop;
      p.setXYZ(i, x * CELL_R * d, y * CELL_R * d, z * CELL_R * d);
    }
    p.needsUpdate = true; c.geo.computeVertexNormals();
  }

  const DEAD = new THREE.Color(0x8c7f78), LIVE = new THREE.Color(0xe2b3ef);
  function applyMicro(st, t) {
    O.cells.forEach((c) => (c.g.visible = false)); O.inks.forEach((k) => (k.visible = false));
    for (const s of st.cells) {
      const c = O.cells[s.i], die = s.die || 0, pop = s.pop || 0;
      c.g.visible = true; c.g.position.copy(s.pos); c.g.rotation.set(0.2, s.spin || 0, 0.1);
      c.g.updateMatrixWorld();
      deformCell(c, t, s.pods || [], die, pop);
      c.mem.color.copy(LIVE).lerp(DEAD, die); c.mem.opacity = 0.3 * (1 - pop); c.inner.opacity = 0.22 * (1 - pop);
      c.rim.uniforms.a.value = (1 - pop) * (1 - 0.5 * die);
      c.nuc.visible = pop < 0.6; c.nuc.scale.set(1.25 * (1 - 0.4 * die), 0.85 * (1 - 0.4 * die), 1 - 0.4 * die);
      c.nuc.material.color.setHex(0x5a2a8a).lerp(DEAD, die * 0.7);
      const dg = s.digest || 0, target = st.inks.find((k) => k.i === 0);
      const tl = target ? target.pos.clone().sub(s.pos).applyQuaternion(c.g.quaternion.clone().invert()) : v3(0, 0, 0);
      c.granBase.forEach((gb, i) => {
        const orbit = v3(Math.cos(t * 3 + gb.ph) * 0.28, Math.sin(t * 2.6 + gb.ph * 1.3) * 0.28, Math.sin(t * 3.4 + gb.ph) * 0.28);
        V.copy(gb.p).lerp(tl.clone().add(orbit), dg * (i < 18 ? 1 : 0)); M4.compose(V, Q.identity(), S3.setScalar(gb.s * (1 - pop) * (1 + 0.5 * dg))); c.gran.setMatrixAt(i, M4);
      });
      c.gran.instanceMatrix.needsUpdate = true; c.gran.material.emissiveIntensity = 0.2 + 1.6 * dg * (0.6 + 0.4 * Math.sin(t * 12));
      const bp = c.burst.geometry.attributes.position.array;
      c.dirs.forEach((d, i) => { const r = CELL_R * (1 + 2.2 * pop); bp[i * 3] = d.x * r; bp[i * 3 + 1] = d.y * r; bp[i * 3 + 2] = d.z * r; });
      c.burst.geometry.attributes.position.needsUpdate = true; c.burst.material.opacity = pop > 0 ? 0.9 * (1 - pop) : 0;
    }
    for (const s of st.inks) { const k = O.inks[s.i]; k.visible = true; k.position.copy(s.pos); k.rotation.set(t * 0.4 + s.i, t * 0.3 + s.i * 2, 0); }
    O.inkMat.emissiveIntensity = (st.alarm || 0) * (0.5 + 0.5 * Math.sin(t * 14)) * 0.9;
    // blood cells flowing in the capillary
    for (let i = 0; i < O.rbc.count; i++) {
      const ph = ((t * 0.035 + i / O.rbc.count) % 1), p = O.cap.getPointAt(ph);
      E.set(t * 0.5 + i, i * 1.7, t * 0.3); Q.setFromEuler(E); M4.compose(p.add(v3(Math.sin(i * 3.1) * 0.35, Math.cos(i * 2.3) * 0.35, 0)), Q, S3.setScalar(1)); O.rbc.setMatrixAt(i, M4);
    }
    O.rbc.instanceMatrix.needsUpdate = true;
    O.debris.rotation.set(t * 0.01, t * 0.015, 0); O.debris.position.y = Math.sin(t * 0.3) * 0.3;
  }

  function applyBlock(st, t) {
    const nx = st.needleX;
    O.needle.visible = nx !== null && nx !== undefined;
    if (O.needle.visible) { const ph = (t * 7) % 1, y = 0.25 - 1.15 * Math.pow(Math.sin(ph * Math.PI), 2); O.needle.position.set(nx, y, BD / 2 - 0.06); O.needle.rotation.set(0, 0, -0.12); }
    O.inkDeepBase.forEach((d, i) => { const on = d.x < st.deep ? 1 : 0, gr = clamp((st.deep - d.x) * 3); M4.compose(d.p, Q.identity(), S3.setScalar(d.s * on * (0.4 + 0.6 * gr))); O.inkDeep.setMatrixAt(i, M4); });
    O.inkDeep.instanceMatrix.needsUpdate = true;
    const fl = st.flake || 0;
    O.inkTopBase.forEach((d, i) => { const on = d.x < st.deep ? 1 : 0, k = clamp(fl * 1.6 - d.k * 0.6); V.copy(d.p); V.y += k * (1.8 + d.k); V.x += k * 0.4; M4.compose(V, Q.identity(), S3.setScalar(d.s * on * (1 - smooth((k - 0.7) / 0.3)))); O.inkTop.setMatrixAt(i, M4); });
    O.inkTop.instanceMatrix.needsUpdate = true;
    O.flakeBase.forEach((d, i) => { const k = clamp(fl * 1.6 - d.k * 0.6); V.copy(d.p); V.y += k * (1.8 + d.k); V.x += k * 0.4; E.set(k * 2.5 * (d.k - 0.5), d.rot + k * 3, k * 1.5); Q.setFromEuler(E); M4.compose(V, Q, S3.set(d.s, 0.012, d.s).multiplyScalar(k > 0 ? 1 - smooth((k - 0.75) / 0.25) : 1)); O.flakes.setMatrixAt(i, M4); });
    O.flakes.instanceMatrix.needsUpdate = true;
  }

  function applyLymph(st, t) {
    for (let i = 0; i < O.lyInk.count; i++) {
      const ph = (t * 0.16 + hash(i * 5)) % 1, p = O.lyCurve.getPointAt(ph);
      p.add(v3((hash(i * 7) - 0.5) * 0.5, (hash(i * 11) - 0.5) * 0.5, (hash(i * 13) - 0.5) * 0.5));
      E.set(t + i, i, 0); Q.setFromEuler(E); M4.compose(p, Q, S3.setScalar((0.05 + hash(i * 17) * 0.06) * smooth(ph * 8) * (1 - smooth((ph - 0.92) / 0.08)))); O.lyInk.setMatrixAt(i, M4);
    }
    O.lyInk.instanceMatrix.needsUpdate = true;
    O.nodeMat.color.setHex(0xd9a08c).lerp(new THREE.Color(0x1a1c2e), st.dye * 0.85);
    O.nodeMat.sheenColor.setHex(0xffd0c0).lerp(new THREE.Color(0x5a6a9a), st.dye);
    O.speckBase.forEach((d, i) => { const k = clamp(st.dye * 1.6 - d.k * 0.6) + 0.15 * (d.k < 0.15 ? 1 : 0); M4.compose(d.p, Q.identity(), S3.setScalar(d.s * clamp(k))); O.specks.setMatrixAt(i, M4); });
    O.specks.instanceMatrix.needsUpdate = true;
    O.node.rotation.y = Math.sin(t * 0.3) * 0.08;
  }

  function apply(st, t, sc) {
    { const k = 0.0025 * Math.max(3, st.cam.pos.length()) * (st.shake ?? 1); st.cam.pos = st.cam.pos.clone();
      st.cam.pos.x += (Math.sin(t * 2.3) + 0.6 * Math.sin(t * 5.1)) * k; st.cam.pos.y += (Math.sin(t * 1.9 + 1) + 0.5 * Math.sin(t * 4.3)) * k; }
    const m = st.mode, scene = C3.scene;
    O.arm.visible = m === 'arm'; O.block.visible = m === 'block'; O.env.visible = m === 'micro' || m === 'lymph'; O.lymph.visible = m === 'lymph';
    if (m !== 'micro') { O.cells.forEach((c) => (c.g.visible = false)); O.inks.forEach((k) => (k.visible = false)); }
    const inside = m === 'micro' || m === 'lymph';
    scene.fog = inside ? O.fogMicro : null; scene.background = inside ? O.bgMicro : O.studio;
    O.key.position.set(5, 8, 7); O.key.intensity = inside ? 2.0 : m === 'arm' ? 1.7 : 2.4; O.rimL.intensity = inside ? 2.6 : 1.6;
    if (m === 'arm') O.tatMat.opacity = st.ink;
    if (m === 'block') applyBlock(st, t);
    if (m === 'micro') applyMicro(st, t);
    if (m === 'lymph') applyLymph(st, t);
  }

  // ---------- overlay ----------
  function overlay(ctx, sc, st, t) {
    const T = sc.T;
    if (sc.type === 'needle') if (T.deep) banner(ctx, 'DEEP IN THE SKIN', 330, t, T.deep, '#ffd23f');
    if (sc.type === 'layers') {
      label3d(ctx, v3(-0.4, -0.12, BD / 2), 'TOP LAYER', 'falls off every few weeks', t, T.top - 0.1, 1, '#ffe0c8');
      if (T.flake && t < T.flake + 1.4) banner(ctx, 'FALLS OFF!', 330, t, T.flake, '#ff8a5c');
      label3d(ctx, v3(1.2, -1.0, BD / 2), 'DEEPER', 'the ink stays here', t, T.flake + 0.5, 1, '#ffd23f');
    }
    if (sc.type === 'invader') {
      if (t < T.guard) banner(ctx, 'BAD GUY!', 330, t, T.invader, '#ff4d5e');
      if (t > T.guard && t < T.big) label3d(ctx, v3(-0.3, 1.2, 0.9), 'CLEANER CELL', 'it eats germs', t, T.guard + 0.6, 1, '#f2c6ff');
      if (t > T.big - 0.05 && t < T.hold) banner(ctx, 'TOO BIG TO CHEW', 330, t, T.big, '#ffd23f');
      if (t > T.hold) banner(ctx, 'IT JUST HOLDS IT', 330, t, T.hold + 0.1, '#f2c6ff');
    }
    if (sc.type === 'recycle') {
      if (t > T.dies - 0.1 && t < T.fresh) banner(ctx, 'CELL DIES', 330, t, T.dies, '#c9bdb6');
      if (t > T.fresh - 0.1 && t < T.again) banner(ctx, 'NEW CELL', 330, t, T.fresh, '#7fe0ff');
      if (t > T.again - 0.05) { banner(ctx, `CELL #${(st.gen || 0) + 1}`, 330, t, T.again, '#ffd23f'); }
    }
    if (sc.type === 'lymph') {
      if (t > T.dyes - 0.4) label3d(ctx, v3(2.6, 0.5, 1.2), 'LYMPH NODE', 'stained with ink', t, T.dyes - 0.3, 1, '#ffd23f');
    }
    if (st.flash > 0) { ctx.save(); ctx.globalAlpha = clamp(st.flash) * 0.9; ctx.fillStyle = '#2a0508'; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  }

  function sfxPlan(S) {  // every shot is optional, so shorter cuts of the script still get their sounds
    const hk = S('hook'), ar = S('arm'), ne = S('needle'), la = S('layers'), iv = S('invader'), rc = S('recycle'), ly = S('lymph'), en = S('end');
    if (hk) { sfx('zip', hk.T.gulp - 0.3, { gain: -14 }); sfx('sample', hk.T.at + 0.05, { name: 'lowFrequency_explosion', gain: -22 }); }
    if (ar) sfx('whooshDown', ar.T.fade, { dur: 0.6, gain: -20 });
    if (ne) { sfx('type', ne.T.at + 0.05, { dur: ne.T.end - ne.T.at - 0.1, gain: -16 }); const b = ne.T.deep ?? ne.T.hundred; if (b) sfx('stamp', b, { gain: -15 }); }
    if (la) { sfx('pin', la.T.top, { gain: -18 }); sfx('whoosh', la.T.flake, { gain: -16 }); }
    if (iv) {
      sfx('riser', iv.T.at - 1.0, { dur: 1.0, gain: -18 }); sfx('boom', iv.T.at, { gain: -14 }); sfx('buzz', iv.T.invader, { gain: -15 });
      sfx('zip', iv.T.swallow - 0.1, { gain: -15 }); sfx('zip', iv.T.swallow + 0.6, { gain: -18 }); sfx('stamp', iv.T.big, { gain: -16 }); sfx('pin', iv.T.hold, { gain: -17 });
    }
    if (rc) {
      sfx('sample', rc.T.dies, { name: 'lowFrequency_explosion', gain: -20 }); sfx('pin', rc.T.spits, { gain: -13 }); sfx('whoosh', rc.T.spits + 0.05, { gain: -18 });
      sfx('zip', rc.T.fresh + 0.2, { gain: -15 }); [0.45, 1.85].forEach((d) => sfx('pin', rc.T.again + d, { gain: -16 })); [0.75, 2.1].forEach((d) => sfx('zip', rc.T.again + d, { gain: -18 }));
    }
    if (ly) sfx('stamp', ly.T.dyes, { gain: -16 });
    if (en) { sfx('whooshDown', en.T.gulp - 0.45, { dur: 0.7, gain: -14 }); sfx('zip', en.T.gulp + 1.0, { gain: -15 }); }
  }

  C3KITS.tattoo = { build, shots, apply, overlay, sfx: sfxPlan, hdri: 'studio_small_09', exposure: 1.0, lens: { bloom: 0.5, dof: 0.45 },
    cues: ['gulp', 'fade', 'hundred', 'deep', 'top', 'flake', 'invader', 'guard', 'swallow', 'big', 'hold', 'dies', 'spits', 'fresh', 'again', 'escapes', 'dyes', 'drawn'] };
})();
