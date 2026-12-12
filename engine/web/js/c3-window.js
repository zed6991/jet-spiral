// Cinema3D kit "window": an airliner cabin window (three panes + breather hole), sky, wing and clouds.
'use strict';

(() => {
  const WIN_W = 0.9, WIN_H = 1.25, WIN_R = 0.4;
  const PANE_Z = { inner: -0.06, middle: -0.2, outer: -0.33 };
  const HOLE = new THREE.Vector3(0, -0.46, PANE_Z.middle);
  const O = C3.obj;

  function build({ scene }) {
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(80, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthWrite: false,
      map: gradTexture([[0, '#021a4a'], [0.35, '#0b3f8f'], [0.5, '#3a86d4'], [0.57, '#a9d3f3'], [0.62, '#e8eef4'], [1, '#c9d3dd']]) })));
    O.sky = scene.children[scene.children.length - 1];
    O.clouds = [];
    for (let i = 0; i < 22; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: blobTexture(i + 3), transparent: true, depthWrite: false, opacity: 0.95 }));
      const d = 8 + hash(i) * 22; sp.scale.set(d, d * 0.3, 1);
      sp.userData = { x0: (hash(i * 3) - 0.5) * 120, y: -14 - hash(i * 5) * 8, z: -30 - hash(i * 7) * 40, v: 1.5 + hash(i * 9) * 1.5 };
      scene.add(sp); O.clouds.push(sp);
    }
    const wing = new THREE.Mesh(new THREE.BoxGeometry(12, 0.25, 3), new THREE.MeshStandardMaterial({ color: 0xe8ecf0, metalness: 0.35, roughness: 0.35 }));
    wing.position.set(4.2, -2.6, -6); wing.rotation.set(0.08, -0.55, -0.08); scene.add(wing); O.wing = wing;

    const plastic = new THREE.MeshStandardMaterial({ color: 0xd8d2c8, roughness: 0.6, metalness: 0, transparent: true, envMapIntensity: 0.5 });
    const wallS = roundedShape(3.2, 4.2, 0.1); wallS.holes.push(holeOf(roundedShape(WIN_W + 0.34, WIN_H + 0.34, WIN_R + 0.17)));
    const wall = new THREE.Mesh(new THREE.ExtrudeGeometry(wallS, { depth: 0.06, bevelEnabled: false }), plastic);
    wall.position.z = -0.06; scene.add(wall);
    const revS = roundedShape(WIN_W + 0.34, WIN_H + 0.34, WIN_R + 0.17); revS.holes.push(holeOf(roundedShape(WIN_W + 0.02, WIN_H + 0.02, WIN_R + 0.01)));
    const reveal = new THREE.Mesh(new THREE.ExtrudeGeometry(revS, { depth: 0.36, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 4 }), plastic);
    reveal.position.z = -0.4; scene.add(reveal);
    O.wallMat = plastic;

    const glass = (tint, op) => new THREE.MeshPhysicalMaterial({ color: tint, transparent: true, opacity: op, roughness: 0.04, metalness: 0,
      clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.6, emissive: 0x000000, depthWrite: false });
    const paneShape = (inset, hole) => { const s = roundedShape(WIN_W - inset, WIN_H - inset, WIN_R - inset / 2);
      if (hole) { const h = new THREE.Path(); h.absarc(HOLE.x, HOLE.y, 0.012, 0, TAU, true); s.holes.push(h); } return s; };
    O.panes = {};
    for (const [k, inset, th, tint, op, hole] of [['inner', 0.06, 0.012, 0xeef6ff, 0.14, false], ['middle', 0.03, 0.02, 0xd9ecff, 0.2, true], ['outer', 0.0, 0.035, 0xcfe6ff, 0.22, false]]) {
      const m = new THREE.Mesh(new THREE.ExtrudeGeometry(paneShape(inset, hole), { depth: th, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 48 }), glass(tint, op));
      const edge = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 30), new THREE.LineBasicMaterial({ color: 0xbfe2ff, transparent: true, opacity: 0.55 }));
      m.add(edge); m.userData = { z: PANE_Z[k], edge }; m.position.z = PANE_Z[k];
      scene.add(m); O.panes[k] = m;
    }
    O.ring = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.004, 12, 48), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true }));
    O.ring.position.copy(HOLE).add(new THREE.Vector3(0, 0, 0.03)); scene.add(O.ring);
    O.air = new THREE.InstancedMesh(new THREE.SphereGeometry(0.008, 10, 8), new THREE.MeshBasicMaterial({ color: 0x7fe3ff }), 90);
    scene.add(O.air);
    O.arrows = [];
    for (let i = 0; i < 5; i++) { const g = arrowMesh(0xff4d3d, 0.09, 0.008); g.rotation.y = Math.PI; g.userData.y = -0.45 + i * 0.22; scene.add(g); O.arrows.push(g); }
    O.fog = new THREE.Mesh(new THREE.ShapeGeometry(roundedShape(WIN_W - 0.08, WIN_H - 0.08, WIN_R - 0.04), 48),
      new THREE.MeshBasicMaterial({ map: blobTexture(77, true), transparent: true, opacity: 0, depthWrite: false }));
    O.fog.material.map.repeat.set(1.2, 0.9);
    const uv = O.fog.geometry.attributes.uv, pos = O.fog.geometry.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / WIN_W + 0.5, pos.getY(i) / WIN_H + 0.5);
    scene.add(O.fog);

    scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x6a5a48, 0.55));
    const sun = new THREE.DirectionalLight(0xfff1dc, 1.6); sun.position.set(-3, 4, -6); scene.add(sun);
    const fill = new THREE.PointLight(0xffe2c4, 0.8, 8); fill.position.set(1.2, 0.8, 1.6); scene.add(fill);
  }

  const shots = {
    window: (sc, t, u) => ({ cam: camPath({ pos: v3(-0.45, 0.25, 3.3), look: v3(0, -0.05, -0.2), fov: 40 }, { pos: v3(-0.15, -0.05, 2.1), look: v3(0, -0.2, -0.2), fov: 38 }, ease.inOut(u)),
      sep: 0, wall: 1, ring: t > sc.T.hole ? 1 : 0 }),
    macro: (sc, t, u) => ({ cam: camPath({ pos: v3(0.02, -0.44, 0.22), look: v3(0, -0.46, -0.2), fov: 28 }, { pos: v3(0.005, -0.455, 0.06), look: v3(0, -0.46, -0.2), fov: 24 }, ease.out(u)),
      sep: 0, wall: 1, ring: 0.6 }),
    exploded: (sc, t, u) => ({ cam: camPath({ pos: v3(1.9, 0.55, 2.2), look: v3(0, -0.05, -0.2), fov: 38 }, { pos: v3(2.2, 0.35, 1.6), look: v3(0, -0.1, -0.25), fov: 38 }, ease.inOut(u)),
      sep: ease.inOut(prog(t, sc.T.at, sc.T.at + 1.0)), wall: 1 - prog(t, sc.T.at, sc.T.at + 0.5), labels: true, ring: 0 }),
    section: (sc, t, u) => ({ cam: camPath({ pos: v3(3.7, 0.15, -0.05), look: v3(0, -0.08, -0.2), fov: 34 }, { pos: v3(3.3, -0.05, 0.15), look: v3(0, -0.15, -0.2), fov: 34 }, ease.inOut(u)),
      sep: 1, wall: 0, air: true, press: t > sc.T.press ? prog(t, sc.T.press, sc.T.press + 0.5) : 0, section: true }),
    backup: (sc, t, u) => ({ cam: camPath({ pos: v3(2.0, 0.45, 1.3), look: v3(0, -0.05, -0.25), fov: 36 }, { pos: v3(1.8, 0.2, 0.9), look: v3(0, -0.1, -0.25), fov: 36 }, ease.inOut(u)),
      sep: 1, wall: 0, air: true, press: 1, glow: prog(t, sc.T.at + 0.2, sc.T.at + 0.8), backup: true }),
    fog: (sc, t, u) => ({ cam: camPath({ pos: v3(0.05, 0.02, 1.9), look: v3(0, -0.02, -0.25), fov: 40 }, { pos: v3(-0.35, 0.2, 3.2), look: v3(0, -0.05, -0.25), fov: 42 }, ease.inOut(u)),
      sep: 0, wall: 1, fog: 0.85 * (1 - prog(t, sc.T.clear, sc.T.clear + 1.6)) }),
  };

  function apply(st, t) {
    const sepZ = { inner: 0.32, middle: 0, outer: -0.32 };
    const studio = st.wall < 0.5;  // cutaways: dark studio, sky hidden, glass tinted and edge-lit so the parts read
    C3.scene.background = studio ? O.studio : null;
    O.sky.visible = O.wing.visible = !studio; O.clouds.forEach((c) => { c.visible = !studio; });
    for (const [k, m] of Object.entries(O.panes)) {
      m.material.opacity = studio ? { inner: 0.28, middle: 0.34, outer: 0.34 }[k] : { inner: 0.14, middle: 0.2, outer: 0.22 }[k];
      m.material.color.setHex(studio ? { inner: 0x9fd8ff, middle: 0xffe39a, outer: 0x9fd8ff }[k] : 0xdcefff);
      m.userData.edge.material.color.setHex(studio ? (k === 'middle' ? 0xffd23f : 0x7fd8ff) : 0xbfe2ff);
      m.userData.edge.material.opacity = studio ? 1 : 0.5;
      m.position.z = m.userData.z + sepZ[k] * (st.sep || 0);
      m.material.emissive.setHex(0x000000);
    }
    if (st.press) O.panes.outer.material.emissive.setRGB(0.35 * st.press, 0.04 * st.press, 0.02 * st.press);
    if (st.glow) O.panes.middle.material.emissive.setRGB(0.02, 0.35 * st.glow, 0.12 * st.glow);
    O.wallMat.opacity = st.wall; O.wallMat.visible = st.wall > 0.01; O.wallMat.depthWrite = st.wall > 0.99;
    O.ring.visible = !!st.ring; O.ring.material.opacity = (st.ring || 0) * (0.6 + 0.4 * Math.sin(t * 8)); O.ring.scale.setScalar(1 + 0.25 * Math.sin(t * 8));
    O.ring.position.z = O.panes.middle.position.z + 0.03;
    O.fog.visible = !!st.fog; O.fog.material.opacity = st.fog || 0; O.fog.position.z = O.panes.inner.position.z - 0.004;
    O.air.visible = !!st.air;
    if (st.air) {
      const mz = O.panes.middle.position.z, oz = O.panes.outer.position.z, m4 = new THREE.Matrix4();
      for (let i = 0; i < O.air.count; i++) {
        const ph = (t * 0.45 + hash(i * 7)) % 1, a = hash(i * 3) * TAU, rr = 0.03 + hash(i * 5) * 0.5;
        let p;
        if (ph < 0.5) { const k = ph / 0.5; p = v3(Math.cos(a) * rr * (1 - k), HOLE.y + Math.sin(a) * rr * 0.6 * (1 - k), lerp(0.25, mz, ease.in(k))); }
        else { const k = (ph - 0.5) / 0.5; p = v3(Math.cos(a) * rr * 0.7 * k, HOLE.y + (hash(i * 11) - 0.2) * 0.9 * ease.out(k), lerp(mz - 0.01, (mz + oz) / 2 + (hash(i * 13) - 0.5) * 0.2, ease.out(k))); }
        m4.makeTranslation(p.x, p.y, p.z); O.air.setMatrixAt(i, m4);
      }
      O.air.instanceMatrix.needsUpdate = true;
    }
    O.arrows.forEach((g, i) => {
      g.visible = (st.press || 0) > 0.01;
      const oz = O.panes.outer.position.z; g.position.set(0, g.userData.y, oz + 0.12 - 0.02 * Math.sin(t * 6 + i)); g.scale.setScalar(st.press || 0.001);
    });
    for (const c of O.clouds) { const d = c.userData; c.position.set(((d.x0 - t * d.v * 3) % 120 + 180) % 120 - 60, d.y, d.z); }
  }

  function overlay(ctx, sc, st, t) {
    const P = O.panes;
    if (st.labels) {
      label3d(ctx, v3(-0.35, 0.3, P.inner.position.z), 'SCRATCH PANE', 'the one you can touch', t, sc.T.three, -1);
      label3d(ctx, v3(0.25, 0.42, P.middle.position.z), 'MIDDLE PANE', 'has the hole', t, sc.T.three + 0.25, 1, '#ffd23f');
      label3d(ctx, v3(0.3, -0.3, P.outer.position.z), 'OUTER PANE', null, t, sc.T.three + 0.5, 1);
    }
    if (st.section) {
      label3d(ctx, v3(0, 0.05, 0.02), 'CABIN AIR', null, t, sc.T.at + 0.2, -1, '#7fe3ff');
      if (st.press > 0) label3d(ctx, v3(0, 0.2, P.outer.position.z), 'TAKES THE PRESSURE', null, t, sc.T.press, 1, '#ff6b5a');
    }
    if (st.backup) label3d(ctx, v3(0, 0.35, P.middle.position.z), 'BACKUP', 'if the outer pane fails', t, sc.T.at + 0.3, 1, '#5dff9e');
  }

  function sfxPlan(S) {
    sfx('sample', S('window').T.hole, { name: 'glass', gain: -16 });
    sfx('riser', S('macro').T.at - 0.1, { dur: 1.0, gain: -22 });
    sfx('boom', S('exploded').T.at + 0.1, { gain: -19 });
    [0, 1, 2].forEach((k) => sfx('sample', S('exploded').T.three + k * 0.25, { name: 'select', gain: -18, rate: 1 + k * 0.1 }));
    sfx('sample', S('section').T.at + 0.2, { name: 'forceField', gain: -24, rate: 0.8 });
    sfx('sample', S('section').T.press, { name: 'impactMetal_heavy', gain: -18 });
    sfx('sample', S('backup').T.at + 0.2, { name: 'confirmation', gain: -17 });
    sfx('sample', S('fog').T.clear, { name: 'glass', gain: -18, rate: 0.8 });
  }

  C3KITS.window = { build, shots, apply, overlay, sfx: sfxPlan, hdri: 'kloofendal_48d_partly_cloudy_puresky', cues: ['hole', 'three', 'press', 'clear'] };
})();
