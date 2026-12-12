// Cinema3D kit "roman": NASA's Nancy Grace Roman Space Telescope. A lit spacecraft (gold-foil bus, open barrel with a
// glossy primary mirror, blue solar wings), two identical 2.4 m mirrors side by side (Hubble vs Roman), a deep-field of
// galaxies with a small "Hubble" frame and a 100x bigger "Roman" frame, the 18-sensor focal plane lighting up, the
// Earth-to-L2 line with data packets, and an expanding cloud of galaxies for dark energy.
'use strict';

(() => {
  const O = C3.obj;
  const GOLD = 0xd9a441;
  const SKY = 44, HUB = 4, ROM = 40;  // deep-field plane size and the two frame sizes (100x the area)
  const TILE_COLS = 3, TILE_ROWS = 6, TILES = TILE_COLS * TILE_ROWS;
  const EARTH = v3(0, -3.6, 0), L2 = v3(0, 5.4, 0), EARTH_R = 2.4;

  const basic = (color, extra = {}) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...extra });

  function dish(R, hole, depth, mat, rimMat) {  // a shallow parabolic mirror, opening towards +y
    const pts = [], N = 40;
    for (let i = 0; i <= N; i++) { const r = hole + (R - hole) * i / N; pts.push(new THREE.Vector2(r, depth * (r * r) / (R * R))); }
    const g = new THREE.Group();
    const face = new THREE.Mesh(new THREE.LatheGeometry(pts, 96), mat); face.material.side = THREE.DoubleSide; g.add(face);
    const back = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 0.9, 0.1 * R, 64), rimMat); back.position.y = -0.05 * R; g.add(back);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.03 * R, 12, 96), rimMat); rim.rotation.x = Math.PI / 2; rim.position.y = depth; g.add(rim);
    return g;
  }


  // binary STL -> flat-shaded BufferGeometry (NASA's Roman model, assets/models/roman.stl, 544k triangles, mm)
  function parseSTL(buf) {
    const dv = new DataView(buf), n = dv.getUint32(80, true), pos = new Float32Array(n * 9);
    for (let i = 0; i < n; i++) { const o = 84 + i * 50 + 12; for (let k = 0; k < 9; k++) pos[i * 9 + k] = dv.getFloat32(o + k * 4, true); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.computeVertexNormals();
    // per-triangle colours: the thin flat sheet at z ~ 0 is the solar array; everything else is bare structure
    const nor = g.attributes.normal.array, col = new Float32Array(n * 9);
    for (let i = 0; i < n; i++) {
      const nz = nor[i * 9 + 2], zs = [pos[i * 9 + 2], pos[i * 9 + 5], pos[i * 9 + 8]], thin = zs.every((z) => Math.abs(z) < 1.3);
      const xm = (pos[i * 9] + pos[i * 9 + 3] + pos[i * 9 + 6]) / 3;
      let c;
      if (thin && nz < -0.9) c = [0.015, 0.04, 0.16];                 // solar cells (underside of the flat array)
      else if (thin && nz > 0.9) c = [0.5, 0.51, 0.55];              // array back
      else if (xm < -100) c = [0.6, 0.61, 0.64];                    // antenna
      else if (xm < -34) c = [0.62, 0.34, 0.05];                      // gold-foil bus
      else if (xm < 58) c = [0.36, 0.38, 0.43];                      // barrel + instrument carrier
      else c = [0.16, 0.17, 0.2];                                    // far end
      for (let k = 0; k < 3; k++) col.set(c, i * 9 + k * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  }
  async function load() { O.stl = parseSTL(await (await fetch('assets/models/roman.stl')).arrayBuffer()); }

  function makeRoman() {
    const g = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({ color: 0x14171d, metalness: 0.55, roughness: 0.62, envMapIntensity: 0.35 });
    const silver = new THREE.MeshStandardMaterial({ color: 0xc9ced8, metalness: 0.8, roughness: 0.38, envMapIntensity: 0.7 });
    const mirror = new THREE.MeshStandardMaterial({ color: 0xdfe6f2, metalness: 1, roughness: 0.07, envMapIntensity: 1.6 });
    const foil = new THREE.MeshStandardMaterial({ color: 0xd6a02e, metalness: 1.0, roughness: 0.28, bumpMap: noiseTexture(5, [128, 128, 128], 60, 256, 1.5), bumpScale: 1.1, envMapIntensity: 1.0 });
    // barrel (open at the top): dark outside, black inside, a bright rim and two silver bands
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 2.6, 64, 1, true), metal); barrel.position.y = 2.0; g.add(barrel);
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(1.04, 1.04, 2.6, 64, 1, true), new THREE.MeshBasicMaterial({ color: 0x020305, side: THREE.BackSide })); inner.position.y = 2.0; g.add(inner);
    const topRim = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.05, 12, 64), silver); topRim.rotation.x = Math.PI / 2; topRim.position.y = 3.3; g.add(topRim);
    for (const y of [1.0, 2.55]) { const band = new THREE.Mesh(new THREE.CylinderGeometry(1.075, 1.075, 0.14, 64), silver); band.position.y = y; g.add(band); }
    // primary mirror deep inside, secondary on three struts
    const prim = dish(0.98, 0.14, 0.2, mirror, metal); prim.position.y = 0.85; g.add(prim);
    const sec = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.09, 32), metal); sec.position.y = 3.15; g.add(sec);
    for (let i = 0; i < 3; i++) { const arm = new THREE.Group(); const st = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.03, 0.03), metal); st.position.x = 0.55; arm.add(st); arm.position.y = 3.15; arm.rotation.y = i * TAU / 3; g.add(arm); }
    // gold-foil bus, white radiator plate
    const bus = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.6, 2.6), foil); bus.position.y = -0.1; g.add(bus);
    const rad = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 2.2), silver); rad.position.y = -1.0; g.add(rad);
    // two solar wings with cell grids
    const cells = canvasTexture(512, 256, (c, w, h) => {
      c.fillStyle = '#0c1a48'; c.fillRect(0, 0, w, h);
      const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, 'rgba(90,140,255,0.28)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(190,205,240,0.55)'; c.lineWidth = 2;
      for (let x = 0; x <= w; x += w / 8) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
      for (let y = 0; y <= h; y += h / 4) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    });
    const face = new THREE.MeshStandardMaterial({ map: cells, metalness: 0.6, roughness: 0.3, envMapIntensity: 1.2 });
    const back = new THREE.MeshStandardMaterial({ color: 0x1a1d26, metalness: 0.4, roughness: 0.6 });
    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.06, 2.4), [back, back, face, back, back, back]);
      wing.position.set(s * 3.1, -0.1, 0); wing.rotation.z = s * -0.12; g.add(wing);
      const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 12), silver); boom.rotation.z = Math.PI / 2; boom.position.set(s * 1.45, -0.1, 0); g.add(boom);
    }
    return g;
  }

  function starField() {
    const n = 2600, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), r = rng(11);
    for (let i = 0; i < n; i++) {
      const th = r() * TAU, ph = Math.acos(2 * r() - 1), R = 160;
      pos.set([R * Math.sin(ph) * Math.cos(th), R * Math.cos(ph), R * Math.sin(ph) * Math.sin(th)], i * 3);
      const b = 0.35 + 0.65 * r() ** 2, tint = r();
      col.set([b * (tint < 0.2 ? 1 : 0.85), b * 0.9, b * (tint > 0.7 ? 1 : 0.85)], i * 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return new THREE.Points(g, new THREE.PointsMaterial({ size: 2.4, sizeAttenuation: false, vertexColors: true, toneMapped: false, fog: false }));
  }

  function earthMesh() {
    const map = canvasTexture(1024, 512, (g, w, h) => {
      const sea = g.createLinearGradient(0, 0, 0, h); sea.addColorStop(0, '#12386e'); sea.addColorStop(0.5, '#0d5a9c'); sea.addColorStop(1, '#12386e'); g.fillStyle = sea; g.fillRect(0, 0, w, h);
      const r = rng(3);
      const blob = (n, cols, rMin, rMax, a) => { for (let i = 0; i < n; i++) { const x = r() * w, y = 60 + r() * (h - 120), rad = rMin + r() * (rMax - rMin), gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, cols[Math.floor(r() * cols.length)] + a); gr.addColorStop(1, cols[0] + '00'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); } };
      blob(70, ['#3f7d3c', '#6b8f45', '#a48a4f', '#2f6a3a'], 25, 75, 'ee');
      blob(90, ['#ffffff'], 20, 70, '66');
      g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(0, 0, w, 26); g.fillRect(0, h - 26, w, 26);
    });
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.SphereGeometry(EARTH_R, 96, 64), new THREE.MeshStandardMaterial({ map, roughness: 0.75, metalness: 0, envMapIntensity: 0.25 })));
    const atm = new THREE.Mesh(new THREE.SphereGeometry(EARTH_R * 1.05, 64, 48), new THREE.ShaderMaterial({
      transparent: true, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
      vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'varying vec3 vN; varying vec3 vV; void main(){ float f = pow(max(0.62 - abs(dot(vN, vV)), 0.0), 2.4); gl_FragColor = vec4(0.28, 0.6, 1.0, 1.0) * f * 2.2; }',
    }));
    g.add(atm); return g;
  }

  function galaxyTexture() {  // a deep field: thousands of little galaxies, some big, some tiny
    return canvasTexture(3072, 3072, (g, w, h) => {
      g.fillStyle = '#02030a'; g.fillRect(0, 0, w, h);
      const r = rng(77), pal = [[255, 222, 176], [255, 255, 255], [172, 202, 255], [255, 172, 140]];
      const draw = (n, sMin, sMax) => {
        for (let i = 0; i < n; i++) {
          const x = r() * w, y = r() * h, s = sMin + r() ** 3 * (sMax - sMin), c = pal[Math.floor(r() * pal.length)];
          g.save(); g.translate(x, y); g.rotate(r() * Math.PI); g.scale(1, 0.3 + 0.7 * r());
          const gr = g.createRadialGradient(0, 0, 0, 0, 0, s); gr.addColorStop(0, `rgba(${c},0.95)`); gr.addColorStop(0.35, `rgba(${c},0.35)`); gr.addColorStop(1, `rgba(${c},0)`);
          g.fillStyle = gr; g.fillRect(-s, -s, s * 2, s * 2); g.restore();
        }
      };
      draw(4200, 4, 26); draw(2600, 1.5, 4);
    });
  }

  function frameOf(size, thick, color) {
    const g = new THREE.Group(), m = basic(color);
    for (const [w, h, x, y] of [[size + 2 * thick, thick, 0, size / 2], [size + 2 * thick, thick, 0, -size / 2], [thick, size, -size / 2, 0], [thick, size, size / 2, 0]]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.02), m); b.position.set(x, y, 0.05); g.add(b);
    }
    return g;
  }

  function dotTexture() { return canvasTexture(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }); }
  function glowSprite(inner, outer, scale) {
    const tx = canvasTexture(256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, inner); gr.addColorStop(0.25, outer); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); s.scale.set(scale, scale, 1); return s;
  }

  function build({ scene }) {
    scene.background = new THREE.Color(0x01020a);
    scene.add(starField());
    O.sun = new THREE.DirectionalLight(0xfff2dd, 2.3); O.sun.position.set(5, 4, 6); scene.add(O.sun);
    O.fill = new THREE.DirectionalLight(0x6f9bff, 0.55); O.fill.position.set(-6, -2, 3); scene.add(O.fill);
    scene.add(new THREE.HemisphereLight(0x8fa8ff, 0x0a0c14, 0.18));

    O.rom = makeRoman(); scene.add(O.rom);
    if (O.stl) {  // NASA's real model (mm): centred, scaled so its longest side is ~9 units
      O.stl.computeBoundingBox(); const bb = O.stl.boundingBox, ctr = bb.getCenter(new THREE.Vector3());
      const mesh = new THREE.Mesh(O.stl, new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.6, roughness: 0.36, envMapIntensity: 1.0 }));
      mesh.position.copy(ctr).negate(); const tilt = new THREE.Group(); tilt.rotation.z = Math.PI / 2; tilt.scale.setScalar(7.5 / 248); tilt.add(mesh);
      O.model = new THREE.Group(); O.model.add(tilt); O.model.visible = false; scene.add(O.model);
    }

    // two identical 2.4 m mirrors, stacked (portrait frame): Hubble on top, Roman below
    const mirMat = new THREE.MeshStandardMaterial({ color: 0xdfe6f2, metalness: 1, roughness: 0.06, envMapIntensity: 1.7 });
    O.mir = new THREE.Group();
    O.hubbleRim = new THREE.MeshStandardMaterial({ color: 0xe8ecf4, metalness: 0.7, roughness: 0.35 });
    O.romanRim = new THREE.MeshStandardMaterial({ color: 0x2ee6ff, emissive: 0x2ee6ff, emissiveIntensity: 0.6, metalness: 0.4, roughness: 0.4, toneMapped: false });
    O.mirH = dish(1.25, 0.17, 0.28, mirMat.clone(), O.hubbleRim); O.mirH.position.y = 2.6;
    O.mirR = dish(1.25, 0.17, 0.28, mirMat.clone(), O.romanRim); O.mirR.position.y = -0.4;
    for (const m of [O.mirH, O.mirR]) { m.rotation.x = 0.95; O.mir.add(m); }
    scene.add(O.mir);

    // deep field + two frames
    O.sky = new THREE.Group();
    O.sky.add(new THREE.Mesh(new THREE.PlaneGeometry(SKY, SKY), new THREE.MeshBasicMaterial({ map: galaxyTexture(), toneMapped: false })));
    O.frameH = frameOf(HUB, 0.07, 0xffd23f); O.frameR = frameOf(ROM, 0.5, 0x2ee6ff);
    O.sky.add(O.frameH, O.frameR); scene.add(O.sky);

    // focal plane: 18 sensor tiles, 3 wide x 6 tall
    O.pix = new THREE.Group();
    const board = new THREE.Mesh(new THREE.BoxGeometry(3.7, 7.2, 0.16), new THREE.MeshStandardMaterial({ color: 0x0b0d13, metalness: 0.5, roughness: 0.45 })); board.position.z = -0.1; O.pix.add(board);
    const grid = canvasTexture(256, 256, (c, w, h) => { c.fillStyle = '#122552'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(140,190,255,0.5)'; c.lineWidth = 1.5; for (let i = 0; i <= 16; i++) { c.beginPath(); c.moveTo(i * w / 16, 0); c.lineTo(i * w / 16, h); c.moveTo(0, i * h / 16); c.lineTo(w, i * h / 16); c.stroke(); } });
    O.tiles = [];
    for (let i = 0; i < TILES; i++) {
      const cx = (i % TILE_COLS - (TILE_COLS - 1) / 2) * 1.1, cy = ((TILE_ROWS - 1) / 2 - Math.floor(i / TILE_COLS)) * 1.1;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.0, 0.05), new THREE.MeshStandardMaterial({ color: GOLD, metalness: 0.95, roughness: 0.35 })); frame.position.set(cx, cy, 0);
      const mat = new THREE.MeshStandardMaterial({ map: grid, color: 0xffffff, emissive: 0x2ee6ff, emissiveIntensity: 0, emissiveMap: grid, metalness: 0.6, roughness: 0.25, toneMapped: false });
      const tile = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.88, 0.06), mat); tile.position.set(cx, cy, 0.04);
      O.pix.add(frame, tile); O.tiles.push(mat);
    }
    scene.add(O.pix);

    // Earth, the sun's glow, the Earth-to-L2 line of dots, data packets, a small Roman
    O.orb = new THREE.Group();
    O.earth = earthMesh(); O.earth.position.copy(EARTH); O.orb.add(O.earth);
    O.sunGlow = glowSprite('rgba(255,244,214,1)', 'rgba(255,190,90,0.55)', 90); O.sunGlow.position.set(0, -34, -14); O.orb.add(O.sunGlow);
    O.dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 8, 6), basic(0xbfe9ff), 46); O.orb.add(O.dots);
    { const m4 = new THREE.Matrix4(); for (let i = 0; i < 46; i++) { m4.makeTranslation(0, lerp(EARTH.y + EARTH_R + 0.5, L2.y - 0.9, i / 45), 0); O.dots.setMatrixAt(i, m4); } }
    O.packets = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.4, 0.14), basic(0x2ee6ff), 22); O.orb.add(O.packets);
    O.romSmall = O.model ? O.model.clone() : makeRoman(); O.romSmall.visible = true; O.romSmall.scale.setScalar(O.model ? 0.34 : 0.5); O.romSmall.position.copy(L2); O.orb.add(O.romSmall);
    scene.add(O.orb);

    // dark energy: a cloud of galaxies that pushes outward faster and faster
    const n = 1500, r = rng(41), base = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const th = r() * TAU, ph = Math.acos(2 * r() - 1), R = 2 + 11 * Math.cbrt(r());
      base.set([R * Math.sin(ph) * Math.cos(th) * 0.8, R * Math.cos(ph) * 1.5, R * Math.sin(ph) * Math.sin(th)], i * 3);
      const c = r() < 0.5 ? [1, 0.85, 0.6] : r() < 0.6 ? [0.7, 0.82, 1] : [1, 1, 1]; col.set(c, i * 3);
    }
    O.darkBase = base;
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(base), 3)); dg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    O.dark = new THREE.Points(dg, new THREE.PointsMaterial({ size: 22, sizeAttenuation: false, map: dotTexture(), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    O.darkGlow = glowSprite('rgba(170,110,255,0.9)', 'rgba(90,50,200,0.35)', 60); O.darkGlow.position.z = -6;
    O.darkGrp = new THREE.Group(); O.darkGrp.add(O.dark, O.darkGlow); scene.add(O.darkGrp);
  }

  const cam = (a, b, u) => camPath(a, b, u);
  const P = (pos, look, fov) => ({ pos, look, fov });

  const shots = {
    hero: (sc, t, u) => ({ mode: 'craft', ry: Math.PI + 0.7 - (t - sc.T.at) * 0.12, cam: cam(P(v3(4, 2.5, 19), v3(0, 0.3, 0), 36), P(v3(1.5, 1.5, 13.5), v3(0, 0.2, 0), 36), ease.inOut(u)), dof: 0.3 }),
    mirror: (sc, t, u) => ({ mode: 'mirrors', cam: cam(P(v3(0, 0.8, 13), v3(0, 0.8, 0), 40), P(v3(0, 0.8, 11.5), v3(0, 0.8, 0), 40), ease.inOut(u)), dof: 0.2, focus: v3(0, 0.8, 0) }),
    sky: (sc, t, u) => {
      const z = prog(t, sc.T.roman - 0.2, sc.T.roman + 2.6, ease.inOut);
      return { mode: 'sky', roman: z > 0.02, cam: { pos: v3(0, 0, 13 * Math.pow(128 / 13, z) - 0.5 * 0), look: v3(0, 0, 0), fov: 34 }, dof: 0, bloom: 0.5, z };
    },
    callback: (sc, t, u) => ({ mode: 'mirrors', cam: cam(P(v3(0, 0.8, 12.5), v3(0, 0.8, 0), 40), P(v3(0, 0.8, 10.2), v3(0, 0.8, 0), 40), ease.out(u)), dof: 0.2, focus: v3(0, 0.8, 0) }),
    pixels: (sc, t, u) => ({ mode: 'pixels', lit: prog(t, sc.T.sensors, sc.T.sensors + 1.6, ease.lin), cam: cam(P(v3(5, 3.5, 11), v3(0, 0.4, 0), 36), P(v3(1.6, 1.2, 8.2), v3(0, 0.3, 0), 36), ease.inOut(u)), dof: 0.45, focus: v3(0, 0, 0.1) }),
    orbit: (sc, t, u) => ({ mode: 'orbit', packets: prog(t, sc.T.tb - 0.2, sc.T.tb + 0.4), cam: cam(P(v3(12, 2, 40), v3(0, 0.4, 0), 38), P(v3(6, 1.5, 34), v3(0, 0.4, 0), 38), ease.inOut(u)), dof: 0, bloom: 0.4 }),
    dark: (sc, t, u) => ({ mode: 'dark', tau: Math.max(0, t - sc.T.dark + 1.0), cam: cam(P(v3(0, 0, 34), v3(0, 0, 0), 38), P(v3(0, 0, 28), v3(0, 0, 0), 38), ease.inOut(u)), dof: 0, bloom: 0.7 }),
    finale: (sc, t, u) => ({ mode: 'craft', ry: Math.PI - 0.6 + (t - sc.T.at) * 0.1, cam: cam(P(v3(-3, 2.0, 20), v3(0, 0.3, 0), 36), P(v3(-1, 1.5, 14.5), v3(0, 0.2, 0), 36), ease.out(u)), dof: 0.3 }),
  };


  const D = 15, views = [[0, 0, D], [D * 0.6, 3, D * 0.8], [-D * 0.6, 3, D * 0.8], [0, 0, -D], [D * 0.9, 3, -D * 0.4], [-D * 0.9, 2, -D * 0.4]];
  views.forEach((p, i) => { shots['mt' + i] = () => ({ mode: 'model', cam: { pos: v3(...p), look: v3(0, 0, 0), fov: 36 }, dof: 0, bloom: 0 }); });

  function apply(st, t, sc) {
    { const k = 0.0022 * st.cam.pos.length() * (st.shake ?? 1); st.cam.pos = st.cam.pos.clone();
      st.cam.pos.x += (Math.sin(t * 2.3) + 0.6 * Math.sin(t * 5.1)) * k; st.cam.pos.y += (Math.sin(t * 1.9 + 1) + 0.5 * Math.sin(t * 4.3)) * k; }
    const m = st.mode;
    if (O.model) O.model.visible = m === 'model' || m === 'craft'; O.rom.visible = m === 'craft' && !O.model; O.mir.visible = m === 'mirrors'; O.sky.visible = m === 'sky'; O.pix.visible = m === 'pixels'; O.orb.visible = m === 'orbit'; O.darkGrp.visible = m === 'dark';
    O.sun.position.set(5, 4, 6); O.sun.intensity = 2.3; O.fill.position.set(-6, -2, 3);
    if (m === 'craft') { if (O.model) { O.model.rotation.set(0, st.ry, 0); O.model.position.set(0, 0, 0); } else { O.rom.rotation.set(0, st.ry, 0.22); O.rom.position.y = -1.2; } }
    if (m === 'mirrors') { O.mirH.rotation.y = t * 0.12; O.mirR.rotation.y = -t * 0.12; O.sun.position.set(3, 6, 8); }
    if (m === 'sky') { O.frameR.visible = !!st.roman; }
    if (m === 'pixels') {
      O.tiles.forEach((mat, i) => { const k = clamp(st.lit * TILES - i); mat.emissiveIntensity = k * (0.55 + 0.25 * Math.sin(t * 5 + i)) * (st.lit >= 1 ? 1.15 : 1); });
      O.pix.rotation.y = Math.sin(t * 0.6) * 0.06; O.sun.position.set(4, 5, 8);
    }
    if (m === 'orbit') {
      O.sun.position.set(0, -10, 6); O.sun.intensity = 3.6; O.fill.position.set(0, 8, 8); O.fill.intensity = 0.3;
      O.romSmall.rotation.y = t * 0.3 + (O.model ? Math.PI : 0); O.earth.rotation.y = t * 0.05;
      const m4 = new THREE.Matrix4();
      for (let i = 0; i < O.packets.count; i++) {
        const ph = ((t * 0.9 + hash(i * 3)) % 1), y = lerp(L2.y - 1.0, EARTH.y + EARTH_R + 0.6, ph);
        m4.makeScale(1, st.packets > 0.02 ? 1 : 0.001, 1); m4.setPosition((hash(i * 7) - 0.5) * 0.5, y, (hash(i * 11) - 0.5) * 0.5); O.packets.setMatrixAt(i, m4);
      }
      O.packets.instanceMatrix.needsUpdate = true; O.packets.visible = st.packets > 0.02; O.fill.intensity = 0.55;
    }
    if (m === 'dark') {
      const tau = st.tau, e = 0.04 * tau + 0.03 * tau * tau, p = O.dark.geometry.attributes.position.array, b = O.darkBase;
      for (let i = 0; i < b.length; i++) p[i] = b[i] * (1 + e);
      O.dark.geometry.attributes.position.needsUpdate = true;
      O.darkGlow.material.opacity = 0.55 + 0.25 * Math.sin(t * 2);
    }
  }

  const fmt = (n) => Math.round(n).toLocaleString('en-US');

  function overlay(ctx, sc, st, t) {
    if (sc.type === 'callback') { banner(ctx, 'A NEW UNIVERSE', 210, t, sc.T.whole, '#2ee6ff'); }
    if (sc.type === 'mirror') {
      label3d(ctx, v3(1.3, 2.4, 0.8), '2.4 m', 'HUBBLE', t, sc.T.size - 0.3, 1, '#ffffff');
      label3d(ctx, v3(1.3, -0.6, 0.8), '2.4 m', 'ROMAN', t, sc.T.size + 0.1, 1, '#2ee6ff');
      banner(ctx, 'SAME MIRROR', 300, t, sc.T.same, '#ffd23f');
    }
    if (sc.type === 'sky') {
      if (st.z < 0.3) label3d(ctx, v3(-HUB / 2, HUB / 2, 0), 'HUBBLE', 'the straw', t, sc.T.straw - 0.2, 1, '#ffd23f');
      if (st.z > 0.9) label3d(ctx, v3(ROM / 2, ROM / 2, 0), 'ROMAN', 'the window', t, sc.T.window - 0.1, -1, '#2ee6ff');
      banner(ctx, '100x MORE SKY', 290, t, sc.T.hundred, '#2ee6ff');
    }
    if (sc.type === 'pixels') {
      const n = Math.min(TILES, Math.floor(st.lit * TILES + 0.001));
      if (n > 0) banner(ctx, `${n} SENSORS`, 420, t, sc.T.sensors + 0.05, '#ffd23f');
      const c = prog(t, sc.T.mp, sc.T.mpEnd, ease.out);
      if (c > 0) banner(ctx, `${fmt(300e6 * c)} PIXELS`, 600, t, sc.T.mp, '#2ee6ff');
      banner(ctx, '1000x FASTER', 780, t, sc.T.fast, '#5dff9e');
    }
    if (sc.type === 'orbit') {
      label3d(ctx, EARTH.clone().add(v3(EARTH_R * 0.75, EARTH_R * 0.7, 1.0)), 'EARTH', null, t, sc.T.at + 0.3, 1, '#ffffff');
      label3d(ctx, L2.clone().add(v3(0.7, 0.5, 0)), 'ROMAN', null, t, sc.T.at + 0.6, 1, '#2ee6ff');
      banner(ctx, '1 MILLION MILES', 210, t, sc.T.miles, '#ffd23f');
      banner(ctx, '1.4 TB EVERY DAY', 350, t, sc.T.tb, '#2ee6ff');
    }
    if (sc.type === 'dark') {
      banner(ctx, 'DARK ENERGY', 440, t, sc.T.dark, '#b892ff');
      banner(ctx, 'FASTER AND FASTER', 620, t, sc.T.expand, '#ffd23f');
    }
    if (sc.type === 'finale') {
      banner(ctx, 'FIRST IMAGES', 300, t, sc.T.at + 0.2, '#ffffff');
      banner(ctx, 'EARLY 2027', 470, t, sc.T.date, '#2ee6ff');
    }
  }

  function sfxPlan(S) {
    if (!['hero', 'mirror', 'sky', 'pixels', 'orbit', 'dark', 'finale', 'callback'].every((k) => S(k))) return;  // debug shorts use other shot names
    sfx('sample', S('hero').T.at + 0.1, { name: 'spaceEngineLow', gain: -22, rate: 0.7 });
    sfx('sample', S('mirror').T.same, { name: 'impactPunch_medium', gain: -18 });
    sfx('sample', S('sky').T.hundred, { name: 'impactPunch_medium', gain: -18 });
    sfx('sample', S('pixels').T.sensors, { name: 'select', gain: -18 });
    sfx('sample', S('pixels').T.fast, { name: 'confirmation', gain: -18, v: 1 });
    sfx('sample', S('orbit').T.tb, { name: 'forceField', gain: -22, rate: 1.2 });
    sfx('sample', S('dark').T.dark, { name: 'lowFrequency_explosion', gain: -20 });
    sfx('sample', S('finale').T.date, { name: 'impactPunch_medium', gain: -18 });
    sfx('sample', S('callback').T.whole, { name: 'confirmation', gain: -16 });
  }

  C3KITS.roman = { load, build, shots, apply, overlay, sfx: sfxPlan, hdri: 'studio_small_09', exposure: 0.95, lens: { bloom: 0.5, dof: 0.4 },
    cues: ['same', 'size', 'whole', 'straw', 'roman', 'hundred', 'window', 'sensors', 'mp', 'mpEnd', 'fast', 'miles', 'tb', 'dark', 'expand', 'date'] };
})();
