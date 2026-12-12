// Cinema3D kit "tyre": why tyres have grooves. A lathe-profile tyre (slick or treaded with instanced blocks and
// circumferential grooves) on an alloy rim, rolling on a glossy wet road (treadmill: the road scrolls, the tyre spins).
// Cutaways show a slick riding up onto a water wedge (aquaplaning); a glass-road view from below shows the grooves
// squeezing water out of the contact patch.
'use strict';

(() => {
  const O = C3.obj;
  const R = 0.62, WD = 0.42, GROOVES = [-0.105, 0, 0.105], SPEED = 2.2;

  function tyreProfile(outer) {
    return [[0.40, -0.21], [0.52, -0.222], [0.585, -0.212], [outer - 0.005, -0.18], [outer, -0.15], [outer, 0.15], [outer - 0.005, 0.18], [0.585, 0.212], [0.52, 0.222], [0.40, 0.21]]
      .map(([r, y]) => new THREE.Vector2(r, y));
  }
  function lathe(outer, mat) { const g = new THREE.LatheGeometry(tyreProfile(outer), 160); g.rotateZ(Math.PI / 2); return new THREE.Mesh(g, mat); }

  function build({ scene }) {
    const rubber = new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.82, metalness: 0, envMapIntensity: 0.22 });
    const alloy = new THREE.MeshStandardMaterial({ color: 0x9aa2ab, metalness: 0.7, roughness: 0.28, envMapIntensity: 0.9 });
    O.slick = new THREE.Group(); O.treaded = new THREE.Group();
    O.slick.add(lathe(R, rubber));
    O.treaded.add(lathe(R - 0.022, rubber));
    // tread: 4 ribs of blocks, separated by 3 circumferential grooves, with lateral sipes between blocks
    const ribs = [-0.1575, -0.0525, 0.0525, 0.1575], nb = 64;
    const blocks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.075, 0.024, (TAU * R / nb) * 0.82), rubber, ribs.length * nb);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s1 = new THREE.Vector3(1, 1, 1);
    let k = 0;
    for (const x of ribs) for (let i = 0; i < nb; i++) {
      const a = (i / nb) * TAU + (x > 0 ? 0.02 : 0);
      q.setFromAxisAngle(v3(1, 0, 0), -a);
      m4.compose(v3(x, Math.cos(a) * (R - 0.012), Math.sin(a) * (R - 0.012)), q, s1); blocks.setMatrixAt(k++, m4);
    }
    O.treaded.add(blocks);
    O.worn = new THREE.Group(); O.worn.add(lathe(R - 0.022, rubber));
    const wornBlocks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.075, 0.006, (TAU * R / nb) * 0.82), rubber, ribs.length * nb);
    k = 0;
    for (const x of ribs) for (let i = 0; i < nb; i++) {
      const a = (i / nb) * TAU + (x > 0 ? 0.02 : 0);
      q.setFromAxisAngle(v3(1, 0, 0), -a);
      m4.compose(v3(x, Math.cos(a) * (R - 0.02), Math.sin(a) * (R - 0.02)), q, s1); wornBlocks.setMatrixAt(k++, m4);
    }
    O.worn.add(wornBlocks);
    // glowing groove floors (only lit in the "drainage channels" shot)
    O.grooveGlow = new THREE.Group();
    for (const x of GROOVES) {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.021, R - 0.021, 0.028, 160, 1, true), new THREE.MeshBasicMaterial({ color: 0x38c8ff, toneMapped: false, transparent: true, side: THREE.DoubleSide }));
      ring.rotation.z = Math.PI / 2; ring.position.x = x; O.grooveGlow.add(ring);
    }
    O.treaded.add(O.grooveGlow);
    for (const g of [O.slick, O.treaded, O.worn]) {  // alloy rim + 5 spokes
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.36, 64, 1, true), alloy); rim.rotation.z = Math.PI / 2; g.add(rim);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.3, 32), alloy); hub.rotation.z = Math.PI / 2; g.add(hub);
      for (let i = 0; i < 5; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.07), alloy); sp.position.set(0.12, 0, 0); sp.rotation.x = (i / 5) * TAU; sp.translateY(0.2); g.add(sp); }
      g.position.y = R; scene.add(g);
    }
    // road (treadmill; matte: a glossy one catches the low sun straight into a low camera) + glass road for the underside view
    O.road = new THREE.Mesh(new THREE.PlaneGeometry(8, 30), new THREE.MeshLambertMaterial({ map: noiseTexture(21, [26, 27, 32], 14, 512, 1) }));
    O.road.material.map.repeat.set(2, 7.5); O.road.rotation.x = -Math.PI / 2; scene.add(O.road);
    O.glass = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshPhysicalMaterial({ color: 0xa8d8ff, transparent: true, opacity: 0.18, roughness: 0.05, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide }));
    O.glass.rotation.x = -Math.PI / 2; scene.add(O.glass);
    O.gridLines = new THREE.GridHelper(3, 12, 0x5fb8ff, 0x2a5a80); O.gridLines.position.y = -0.002; scene.add(O.gridLines);
    // water: a film on the road, the wedge in front of a slick, droplets
    const waterMat = new THREE.MeshBasicMaterial({ color: 0x2aa8ff, transparent: true, opacity: 0.45, toneMapped: false, depthWrite: false });
    O.film = new THREE.Mesh(new THREE.BoxGeometry(WD + 0.3, 0.03, 8), waterMat); O.film.position.y = 0.015; scene.add(O.film);
    const wedge = new THREE.Shape(); wedge.moveTo(0, 0); wedge.lineTo(0.5, 0); wedge.quadraticCurveTo(0.12, 0.02, 0, 0.09); wedge.lineTo(0, 0);
    O.wedge = new THREE.Mesh(new THREE.ExtrudeGeometry(wedge, { depth: WD + 0.06, bevelEnabled: false }), waterMat.clone());
    O.wedge.rotation.y = -Math.PI / 2; O.wedge.position.set(-(WD + 0.06) / 2, 0.02, 0); scene.add(O.wedge);
    O.drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.012, 8, 6), new THREE.MeshBasicMaterial({ color: 0x9fdcff, toneMapped: false }), 260);
    scene.add(O.drops);
    O.patch = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0.6, toneMapped: false, depthWrite: false }));
    O.patch.rotation.x = -Math.PI / 2; O.patch.scale.set(0.24, 0.16, 1); O.patch.position.y = 0.035; scene.add(O.patch);
    O.bg = gradTexture([[0, '#0a1422'], [0.6, '#16283a'], [1, '#0a0f16']]);
    scene.add(new THREE.HemisphereLight(0xbfd8ff, 0x20242c, 0.6));
    const key = new THREE.DirectionalLight(0xffffff, 1.7); key.position.set(1.5, 3, -2.5); scene.add(key);  // behind: rim light + wet sheen, no glare in front
    const back = new THREE.DirectionalLight(0x7fb8ff, 1.4); back.position.set(-2, 1.5, -3); scene.add(back);
  }

  // droplets. mode: 'spray' (thrown up behind the contact patch) | 'channel' (squeezed along the grooves, seen from below)
  function drops(t, mode) {
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < O.drops.count; i++) {
      const ph = (t * (mode === 'spray' ? 1.4 : 0.55) + hash(i * 7)) % 1;
      let p;
      if (mode === 'rain') {  // falling streaks over the whole scene
        const x = (hash(i * 3) - 0.5) * 3.2, z = (hash(i * 5) - 0.5) * 4.5;
        p = v3(x, 2.6 * (1 - ((t * 1.1 + hash(i * 7)) % 1)), z);
        m4.compose(p, new THREE.Quaternion(), new THREE.Vector3(0.5, 4.5, 0.5)); O.drops.setMatrixAt(i, m4);
        continue;
      }
      if (mode === 'spray') {
        const side = (hash(i * 3) - 0.5) * WD * 1.2, vy = 0.8 + hash(i * 5) * 1.2, vz = -(1.2 + hash(i * 11) * 1.5);
        p = v3(side * (1 + ph * 1.5), 0.03 + vy * ph - 2.5 * ph * ph, -0.1 + vz * ph);
        if (p.y < 0) p.y = -1;
      } else {
        const x0 = (hash(i * 3) - 0.5) * (WD + 0.1), z = lerp(0.9, -0.9, ph);
        const g = GROOVES.reduce((a, b) => (Math.abs(b - x0) < Math.abs(a - x0) ? b : a));
        const inPatch = prog(z, 0.35, 0.14) * (1 - prog(z, -0.14, -0.35));
        const out = z < -0.14 ? (hash(i) - 0.5) * (-0.14 - z) * 1.2 : 0;
        p = v3(lerp(x0, g, inPatch) + out, 0.02, z);
      }
      m4.makeTranslation(p.x, p.y, p.z); O.drops.setMatrixAt(i, m4);
    }
    O.drops.instanceMatrix.needsUpdate = true;
  }

  const shots = {
    hero: (sc, t, u) => ({ cam: camPath({ pos: v3(0.9, 0.12, 1.5), look: v3(0, 0.55, 0), fov: 46 }, { pos: v3(1.5, 0.3, 2.9), look: v3(0, 0.5, 0), fov: 40 }, ease.out(clamp((t - sc.T.at) / 2.0))), tyre: 'treaded', drops: 'spray' }),  // hook: low and close
    dry: (sc, t, u) => ({ cam: camPath({ pos: v3(3.3, 0.75, 1.7), look: v3(0, 0.45, 0), fov: 38 }, { pos: v3(2.8, 0.6, 1.3), look: v3(0, 0.42, 0), fov: 38 }, ease.inOut(u)), tyre: 'slick',
      patch: ['green', prog(t, sc.T.best - 0.2, sc.T.best + 0.4)] }),
    smooth: (sc, t, u) => ({ drops: 'rain', cam: camPath({ pos: v3(4.6, 0.6, 0.3), look: v3(0, 0.5, 0.2), fov: 36 }, { pos: v3(4.1, 0.5, 0.3), look: v3(0, 0.45, 0.2), fov: 36 }, ease.inOut(u)), tyre: 'slick', film: 1,
      wedge: prog(t, sc.T.ride - 0.3, sc.T.ride + 0.6), lift: 0.035 * prog(t, sc.T.ride, sc.T.ride + 0.8, ease.inOut) }),
    aqua: (sc, t, u) => ({ cam: camPath({ pos: v3(2.6, 0.3, 0.7), look: v3(0, 0.25, 0.2), fov: 34 }, { pos: v3(2.3, 0.25, 0.6), look: v3(0, 0.2, 0.15), fov: 34 }, ease.inOut(u)), tyre: 'slick', film: 1, wedge: 1, lift: 0.035,
      patch: ['red', prog(t, sc.T.at + 0.3, sc.T.at + 0.8)], spinFast: true, drops: 'rain' }),  // aquaplaning: the tyre spins without traction
    grooves: (sc, t, u) => ({ cam: camPath({ pos: v3(0.7, 1.75, 1.3), look: v3(0, 1.16, 0.3), fov: 36 }, { pos: v3(0.55, 1.6, 1.05), look: v3(0, 1.15, 0.3), fov: 34 }, ease.inOut(u)), tyre: 'treaded',
      glow: prog(t, sc.T.chan - 0.2, sc.T.chan + 0.3) }),
    below: (sc, t, u) => ({ cam: camPath({ pos: v3(0.15, -1.25, 0.75), look: v3(0, 0.05, 0), fov: 44 }, { pos: v3(0.1, -1.05, 0.6), look: v3(0, 0.05, 0), fov: 44 }, ease.inOut(u)), tyre: 'treaded', glass: true, drops: 'channel', glow: 1 }),
    grip: (sc, t, u) => ({ cam: camPath({ pos: v3(2.6, 0.55, -2.2), look: v3(0, 0.45, 0), fov: 40 }, { pos: v3(2.2, 0.45, -1.8), look: v3(0, 0.42, 0), fov: 40 }, ease.inOut(u)), tyre: 'treaded', drops: 'spray',
      patch: ['green', prog(t, sc.T.at + 0.4, sc.T.at + 0.9)] }),
    worn: (sc, t, u) => ({ cam: camPath({ pos: v3(2.9, 0.42, 0.95), look: v3(0, 0.3, 0.1), fov: 34 }, { pos: v3(2.5, 0.32, 0.75), look: v3(0, 0.25, 0.1), fov: 34 }, ease.inOut(u)), tyre: 'worn', film: 1,
      wedge: prog(t, sc.T.worn, sc.T.worn + 0.8), lift: 0.025 * prog(t, sc.T.worn + 0.3, sc.T.worn + 1.0, ease.inOut), patch: ['red', prog(t, sc.T.worn + 0.4, sc.T.worn + 0.9)], drops: 'rain' }),
  };

  function apply(st, t) {
    C3.scene.background = O.bg;
    O.slick.visible = st.tyre === 'slick'; O.treaded.visible = st.tyre === 'treaded'; O.worn.visible = st.tyre === 'worn';
    const tyre = O[st.tyre];
    tyre.position.y = R + (st.lift || 0);
    tyre.rotation.x = t * SPEED * (st.spinFast ? 1.8 : 1) / R;  // rolling toward +z
    // treadmill: +rotation.x moves the contact point toward -z, and a rising texture offset moves the road toward +z,
    // so the offset must fall; 0.25 = tiles per metre (30 m plane, 7.5 repeats) -> road speed == tread speed, no slip
    O.road.material.map.offset.y = (((-t * SPEED * 0.25) % 1) + 1) % 1;
    O.road.visible = !st.glass; O.glass.visible = O.gridLines.visible = !!st.glass;
    O.film.visible = !!st.film; O.wedge.visible = (st.wedge || 0) > 0.01; O.wedge.scale.set(1, Math.max(0.01, st.wedge || 0), 1);
    O.wedge.position.z = 0.02;
    O.grooveGlow.visible = (st.glow || 0) > 0.01; O.grooveGlow.children.forEach((g) => { g.material.opacity = (st.glow || 0) * (0.7 + 0.3 * Math.sin(t * 6)); });
    O.drops.visible = !!st.drops; if (st.drops) drops(t, st.drops);
    O.patch.visible = !!st.patch;
    if (st.patch) { O.patch.material.color.setHex(st.patch[0] === 'red' ? 0xff3b30 : 0x3bff7a); O.patch.material.opacity = 0.65 * st.patch[1]; }
  }

  function overlay(ctx, sc, st, t) {
    if (sc.type === 'smooth') { if (st.wedge < 0.5) label3d(ctx, v3(0, 0.03, -1.1), 'WATER FILM', null, t, sc.T.film, -1, '#6fd0ff'); if (st.wedge > 0.5) label3d(ctx, v3(0, 0.05, 0.45), 'WATER WEDGE', 'lifts the tyre', t, sc.T.ride + 0.3, 1, '#6fd0ff'); }
    if (sc.type === 'aqua') { banner(ctx, 'AQUAPLANING', 520, t, sc.T.at + 0.2, '#ff5a4a'); label3d(ctx, v3(0, 0.03, 0), 'NO GRIP', null, t, sc.T.grip, 1, '#ff6b5a'); }
    if (sc.type === 'grooves') label3d(ctx, v3(0.105, R + R * Math.cos(0.5), R * Math.sin(0.5)), 'DRAINAGE CHANNELS', null, t, sc.T.chan, 1, '#6fd0ff');
    if (sc.type === 'below') label3d(ctx, v3(0.1, 0.02, -0.06), 'WATER OUT', 'through the grooves', t, sc.T.out, 1, '#6fd0ff');
    if (sc.type === 'grip') banner(ctx, 'GRIP', 520, t, sc.T.at + 0.5, '#5dff9e');
    if (sc.type === 'dry') { label3d(ctx, v3(0, 0.02, 0.12), 'MOST RUBBER ON THE ROAD', null, t, sc.T.best, 1, '#5dff9e'); banner(ctx, 'RACING SLICKS', 520, t, sc.T.slicks, '#ffd23f'); }
    if (sc.type === 'below' && sc.T.litres) banner(ctx, 'LITRES PER SECOND', 460, t, sc.T.litres, '#6fd0ff');
    if (sc.type === 'worn') { banner(ctx, 'WORN TREAD', 520, t, sc.T.worn, '#ff5a4a'); label3d(ctx, v3(0.15, 0.03, 0.05), 'NOWHERE FOR WATER TO GO', null, t, sc.T.worn + 0.6, 1, '#ff6b5a'); }
  }

  function sfxPlan(S) {
    for (const k of ['hero', 'grip']) { const s = S(k); sfx('sample', s.T.at + 0.1, { name: 'spaceEngineLow', gain: -24, rate: 0.7 }); }
    const sm = S('smooth'), aq = S('aqua'), gr = S('grooves'), be = S('below');
    sfx('sample', sm.T.ride, { name: 'slime', gain: -20 });
    sfx('sample', aq.T.at + 0.2, { name: 'error', gain: -16 }); sfx('sample', aq.T.grip, { name: 'lowFrequency_explosion', gain: -22 });
    sfx('sample', gr.T.chan, { name: 'forceField', gain: -22, rate: 1.2 });
    sfx('sample', be.T.out, { name: 'slime', gain: -20, v: 1 });
    sfx('sample', S('grip').T.at + 0.5, { name: 'confirmation', gain: -16 });
    sfx('sample', S('dry').T.best, { name: 'confirmation', gain: -18, v: 1 }); sfx('sample', S('dry').T.slicks, { name: 'impactPunch_medium', gain: -18 });
    sfx('sample', be.T.litres, { name: 'select', gain: -18 });
    sfx('sample', S('worn').T.worn, { name: 'error', gain: -16 }); sfx('sample', S('worn').T.worn + 0.4, { name: 'lowFrequency_explosion', gain: -22 });
  }

  C3KITS.tyre = { build, shots, apply, overlay, sfx: sfxPlan, hdri: 'venice_sunset', cues: ['film', 'ride', 'grip', 'chan', 'out', 'best', 'slicks', 'litres', 'worn'], exposure: 0.85 };
})();
