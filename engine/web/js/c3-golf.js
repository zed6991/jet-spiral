// Cinema3D kit "golf": why golf balls have dimples. A real dimpled ball (336 dimples carved into the mesh), a vertical
// wind tunnel (air falls top to bottom to fill the portrait frame): streamlines follow potential flow round the ball
// and break away at the separation point (early for a smooth ball, late for a dimpled one) into a visible wake
// envelope, a boundary-layer macro, and a down-the-range flight comparison.
'use strict';

(() => {
  const O = C3.obj;
  const FLOW = { smooth: { sep: 1.4, far: 1.35, len: 4.5, drag: 1.0 }, dimpled: { sep: 2.0, far: 0.55, len: 2.3, drag: 0.45 } };
  const PSI = [-2.1, -1.7, -1.35, -1.05, -0.8, -0.55, -0.3, -0.1, 0.1, 0.3, 0.55, 0.8, 1.05, 1.35, 1.7, 2.1];

  function dimpledSphere(n = 336, depth = 0.035, rad = 0.105) {
    const g = new THREE.SphereGeometry(1, 320, 160), p = g.attributes.position;
    const C = [], ga = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) * 2 / n, r = Math.sqrt(1 - y * y), th = ga * i; C.push([Math.cos(th) * r, y, Math.sin(th) * r]); }
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize();
      let best = 9;
      for (const c of C) { const dx = v.x - c[0], dy = v.y - c[1], dz = v.z - c[2]; const d = dx * dx + dy * dy + dz * dz; if (d < best) best = d; }
      const d = Math.sqrt(best), k = d < rad ? 1 - (d / rad) ** 2 : 0;
      v.multiplyScalar(1 - depth * k); p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals(); return g;
  }

  // flow coordinates: s runs downstream, n across. Potential flow round a unit cylinder, psi = n (1 - 1/r^2)
  function streamN(s, psi) {
    let n = psi === 0 ? 0 : psi + Math.sign(psi) * 0.5;
    for (let k = 0; k < 24; k++) { const r2 = s * s + n * n, f = n * (1 - 1 / r2) - psi, df = 1 - 1 / r2 + 2 * n * n / (r2 * r2); n -= f / (df || 1e-3); }
    return n;
  }
  const wakeHalf = (s, F) => { const ss = -Math.cos(F.sep), ns = Math.sin(F.sep); return s < ss ? 0 : lerp(ns, F.far, ease.inOut(clamp((s - ss) / 2.2))); };
  function flowN(s, psi, F) {  // streamline, pushed outside the wake once past separation
    let n = streamN(s, psi);
    const hw = wakeHalf(s, F);
    if (s > -Math.cos(F.sep) && Math.abs(n) < hw + 0.08) n = Math.sign(psi) * (hw + 0.08 + Math.abs(psi) * 0.35);
    return n;
  }
  const world = (s, n, z = 0) => v3(n, -s, z);  // downstream = down the screen

  function build({ scene }) {
    const white = new THREE.MeshPhysicalMaterial({ color: 0xd6d6d0, roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.3, envMapIntensity: 0.35 });  // let the key light shape the dimples
    O.dimpled = new THREE.Mesh(dimpledSphere(), white);
    O.smooth = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 64), new THREE.MeshPhysicalMaterial({ color: 0xc9ced6, roughness: 0.2, clearcoat: 0.9, envMapIntensity: 0.4 }));
    O.scuffed = new THREE.Mesh(dimpledSphere(28, 0.03, 0.14), new THREE.MeshPhysicalMaterial({ color: 0xc9c3b4, roughness: 0.55, clearcoat: 0.2, envMapIntensity: 0.35 }));  // an old ball, nicked and dented
    scene.add(O.dimpled, O.smooth, O.scuffed);
    O.lines = {}; O.env = {};
    for (const [k, F] of Object.entries(FLOW)) {
      const g = new THREE.Group();
      for (const psi of PSI) {
        const pts = []; for (let s = -4.5; s <= 5.5; s += 0.05) pts.push(world(s, flowN(s, psi, F)));
        g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 300, 0.012, 6), new THREE.MeshBasicMaterial({ color: 0x7fc8ff, transparent: true, opacity: 0.45, toneMapped: false })));
      }
      scene.add(g); O.lines[k] = g;
      const prof = []; const ss = -Math.cos(F.sep);  // the wake as a translucent envelope of revolution
      for (let s = Math.max(ss, 0.35); s <= ss + F.len; s += 0.05) prof.push(new THREE.Vector2(Math.max(0.001, wakeHalf(s, F) * (1 - ease.in(clamp((s - ss) / F.len)) * 0.35)), -s));
      prof.push(new THREE.Vector2(0.001, -(ss + F.len)));
      const env = new THREE.Mesh(new THREE.LatheGeometry(prof, 64), new THREE.MeshBasicMaterial({ color: 0xff5a1a, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      scene.add(env); O.env[k] = env;
    }
    O.streak = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 10, 6), new THREE.MeshBasicMaterial({ color: 0xe6f6ff, toneMapped: false }), PSI.length * 6);
    O.wake = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 10, 6), new THREE.MeshBasicMaterial({ color: 0xff8a3d, toneMapped: false }), 120);
    O.layer = new THREE.InstancedMesh(new THREE.SphereGeometry(0.007, 8, 6), new THREE.MeshBasicMaterial({ color: 0x9fe8ff, toneMapped: false }), 320);
    scene.add(O.streak, O.wake, O.layer);
    O.drag = arrowMesh(0xff4d3d, 1, 0.06); O.drag.rotation.x = Math.PI / 2; scene.add(O.drag);  // points down (downstream)
    // driving range, seen from behind the tee
    O.range = new THREE.Group();
    const grass = canvasTexture(512, 512, (g, w) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#3f8f3a' : '#4aa043'; g.fillRect(0, i * 64, w, 64); } });
    grass.wrapS = grass.wrapT = THREE.RepeatWrapping; grass.repeat.set(1, 6);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ map: grass, roughness: 0.95 }));
    ground.rotation.x = -Math.PI / 2; ground.position.set(30, 0, 0); O.range.add(ground);
    for (let i = 1; i <= 4; i++) {  // yardage boards
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 1.6), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }));
      board.position.set(i * 5, 0.45, -3.2); O.range.add(board);
    }
    const arc = (dist, peak) => new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => { const f = i / 39; return v3(f * dist, 0.12 + peak * Math.sin(Math.PI * Math.pow(f, 0.8)), 0); }));
    O.arcs = {};
    for (const [k, dist, peak, col, z] of [['smooth', 9, 2.4, 0xff6b5a, -0.9], ['dimpled', 18, 4.2, 0xffd23f, 0.9]]) {
      const curve = arc(dist, peak);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 300, 0.09, 10), new THREE.MeshBasicMaterial({ color: col, toneMapped: false }));
      tube.position.z = z; O.range.add(tube);
      const ball = new THREE.Mesh(k === 'dimpled' ? O.dimpled.geometry : O.smooth.geometry, k === 'dimpled' ? white : O.smooth.material);
      ball.scale.setScalar(0.28); O.range.add(ball);
      const spot = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.4, 40), new THREE.MeshBasicMaterial({ color: col, transparent: true, toneMapped: false }));
      spot.rotation.x = -Math.PI / 2; spot.position.set(dist, 0.02, z); O.range.add(spot);
      O.arcs[k] = { curve, tube, ball, z, dist, spot };
    }
    scene.add(O.range);
    O.sky = gradTexture([[0, '#2d6fc2'], [0.55, '#9fd0f5'], [1, '#e9f5ff']]);
    scene.add(new THREE.HemisphereLight(0xdfefff, 0x303030, 0.45));
    const key = new THREE.DirectionalLight(0xffffff, 1.8); key.position.set(-3, 4, 4); scene.add(key);
    const rim = new THREE.DirectionalLight(0x9fd0ff, 1.4); rim.position.set(3, 2, -4); scene.add(rim);
  }

  function flowParticles(t, F) {
    const m4 = new THREE.Matrix4();
    let i = 0;
    for (const psi of PSI) for (let j = 0; j < 6; j++, i++) {
      const s = -4.5 + ((t * 0.45 + j / 6 + hash(i) * 0.05) % 1) * 10;
      const p = world(s, flowN(s, psi, F)); m4.makeScale(1, 2.2, 1).setPosition(p); O.streak.setMatrixAt(i, m4);
    }
    O.streak.instanceMatrix.needsUpdate = true;
    const ss = -Math.cos(F.sep);
    for (let k = 0; k < O.wake.count; k++) {
      const s = ss + 0.15 + hash(k * 11) * F.len * 0.85, hw = wakeHalf(s, F) * 0.85, a = t * (2 + hash(k) * 2.5) + k;
      const r = hw * (0.25 + 0.75 * hash(k * 13)), az = hash(k * 17) * TAU;
      m4.makeTranslation(Math.cos(a + az) * r, -s + Math.sin(a * 0.8) * 0.2, Math.sin(a + az) * r); O.wake.setMatrixAt(k, m4);
    }
    O.wake.instanceMatrix.needsUpdate = true;
  }

  function layerParticles(t) {  // tumbling air clinging to the dimpled surface, then letting go late
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < O.layer.count; i++) {
      const ph = (t * 0.3 + hash(i * 7)) % 1, th = lerp(0.35, 2.05, ph), az = (hash(i * 5) - 0.5) * 1.4;
      const rr = 1.012 + 0.025 * Math.abs(Math.sin(t * 9 + i * 1.7)) + (ph > 0.9 ? (ph - 0.9) * 2 : 0);
      m4.makeTranslation(Math.sin(th) * rr * Math.cos(az), Math.cos(th) * rr, Math.sin(th) * rr * Math.sin(az)); O.layer.setMatrixAt(i, m4);
    }
    O.layer.instanceMatrix.needsUpdate = true;
  }

  const tunnelCam = (u) => camPath({ pos: v3(0.6, -0.6, 11.5), look: v3(0, -1.1, 0), fov: 42 }, { pos: v3(0.3, -0.8, 10.2), look: v3(0, -1.2, 0), fov: 42 }, ease.inOut(u));
  const shots = {
    hero: (sc, t, u) => { const k = ease.outQuint(clamp((t - sc.T.at) / 1.1));  // hook: the ball rockets at the lens, spinning
      return { cam: camPath({ pos: v3(0, 0.3, 30), look: v3(0, 0, 0), fov: 40 }, { pos: v3(0.15, 0.1, 3.5), look: v3(0, 0, 0), fov: 38 }, k), ball: 'dimpled', spin: t * 0.5 + (1 - k) * 14 }; },
    smooth: (sc, t, u) => ({ cam: tunnelCam(u), ball: 'smooth', flow: 'smooth', drag: prog(t, sc.T.wake, sc.T.wake + 0.6) }),
    layer: (sc, t, u) => ({ cam: camPath({ pos: v3(2.2, 0.9, 2.4), look: v3(0.85, 0.1, 0), fov: 32 }, { pos: v3(1.9, 0.6, 2.0), look: v3(0.9, 0.0, 0), fov: 30 }, ease.inOut(u)), ball: 'dimpled', layer: true, spin: 0.6 }),
    dimpled: (sc, t, u) => ({ cam: tunnelCam(u), ball: 'dimpled', flow: 'dimpled', drag: prog(t, sc.T.drag - 0.3, sc.T.drag + 0.3) }),
    history: (sc, t, u) => ({ cam: camPath({ pos: v3(0, -0.65, 8.6), look: v3(0, -0.9, 0), fov: 40 }, { pos: v3(0, -0.75, 7.9), look: v3(0, -0.9, 0), fov: 40 }, ease.inOut(u)),  // stacked: portrait frame
      history: true, scuff: pop(t, sc.T.scuffed - 0.1, 0.4), spin: t * 0.6 }),
    count: (sc, t, u) => ({ cam: camPath({ pos: v3(-0.4, 0.35, 3.9), look: v3(0, 0, 0), fov: 38 }, { pos: v3(0.35, 0.15, 3.3), look: v3(0, 0, 0), fov: 38 }, ease.inOut(u)), ball: 'dimpled', spin: t * 0.45 }),
    flight: (sc, t, u) => ({ cam: camPath({ pos: v3(-5.5, 13, 0), look: v3(10, 0, 0), fov: 52 }, { pos: v3(-6.5, 14, 0.5), look: v3(10.5, 0, 0), fov: 52 }, ease.inOut(u)), range: true,
      fly: { smooth: prog(t, sc.T.at + 0.2, sc.T.twice - 0.3, ease.inOut), dimpled: prog(t, sc.T.at + 0.2, sc.T.twice + 0.5, ease.inOut) } }),
  };

  function apply(st, t) {
    const range = !!st.range;
    C3.scene.background = range ? O.sky : O.studio;
    O.range.visible = range;
    O.dimpled.visible = !range && st.ball === 'dimpled'; O.smooth.visible = !range && (st.ball === 'smooth' || !!st.history);
    O.dimpled.rotation.set(0.4, st.spin ?? 0.6, 0.1);
    O.scuffed.visible = !!st.history && st.scuff > 0.01;
    O.smooth.position.set(0, st.history ? 1.2 : 0, 0); O.smooth.scale.setScalar(st.history ? 0.85 : 1); O.smooth.rotation.set(0, st.history ? st.spin : 0, 0);
    if (st.history) { O.scuffed.position.set(0, -1.2, 0); O.scuffed.scale.setScalar(Math.max(0.01, 0.85 * st.scuff)); O.scuffed.rotation.set(0.3, st.spin * 0.8, 0); }
    for (const k of Object.keys(FLOW)) { O.lines[k].visible = O.env[k].visible = st.flow === k; }
    O.streak.visible = O.wake.visible = !!st.flow;
    if (st.flow) flowParticles(t, FLOW[st.flow]);
    O.layer.visible = !!st.layer; if (st.layer) layerParticles(t);
    O.drag.visible = (st.drag || 0) > 0.01 && !!st.flow;
    if (O.drag.visible) { const L = FLOW[st.flow].drag * 2.6 * st.drag; O.drag.scale.set(1.3, 1.3, Math.max(0.01, L)); O.drag.position.set(2.1, -0.6, 0); }
    if (range) for (const [k, a] of Object.entries(O.arcs)) {
      const f = st.fly[k], idx = a.tube.geometry.index.count;
      a.tube.geometry.setDrawRange(0, Math.floor(idx * f / 6) * 6);
      const p = a.curve.getPointAt(clamp(f)); a.ball.position.set(p.x, p.y, a.z);
      a.spot.visible = f >= 1; a.spot.scale.setScalar(1 + 0.3 * Math.sin(t * 6));
    }
  }

  function overlay(ctx, sc, st, t) {
    const F = st.flow ? FLOW[st.flow] : null;
    if (sc.type === 'smooth') { label3d(ctx, v3(0.8, 0.7, 0.5), 'SMOOTH BALL', null, t, sc.T.at + 0.2, 1); label3d(ctx, v3(0.9, -2.6, 0), 'HUGE WAKE', null, t, sc.T.wake, -1, '#ff9a5a'); if (st.drag > 0.5) label3d(ctx, v3(2.1, -2.2, 0), 'DRAG', null, t, sc.T.wake + 0.4, -1, '#ff6b5a'); }
    if (sc.type === 'layer') label3d(ctx, v3(0.95, 0.35, 0.15), 'TURBULENT LAYER', 'hugs the ball', t, sc.T.turb, -1, '#7fe3ff');
    if (sc.type === 'dimpled') { label3d(ctx, v3(0.5, -1.6, 0), 'SMALL WAKE', null, t, sc.T.at + 0.3, 1, '#ffb070'); label3d(ctx, v3(2.1, -1.3, 0), 'LESS DRAG', null, t, sc.T.drag, -1, '#ff6b5a'); }
    if (sc.type === 'history') {
      label3d(ctx, v3(0.55, 1.75, 0), 'EARLY BALLS: SMOOTH', null, t, sc.T.at + 0.3, 1);
      if (st.scuff > 0.5) label3d(ctx, v3(0.6, -0.75, 0.2), 'OLD & SCUFFED', null, t, sc.T.scuffed + 0.2, 1, '#ffd23f');
      banner(ctx, 'FLEW FURTHER', 800, t, sc.T.further, '#ffd23f');
    }
    if (sc.type === 'count') banner(ctx, '300 - 500 DIMPLES', 360, t, sc.T.count, '#ffd23f');
    if (sc.type === 'flight') {
      if (st.fly.smooth >= 1) label3d(ctx, v3(O.arcs.smooth.dist, 0.1, -0.9), 'SMOOTH', null, t, sc.T.twice - 0.3, -1, '#ff8a7a');
      if (st.fly.dimpled >= 1) label3d(ctx, v3(O.arcs.dimpled.dist, 0.1, 0.9), 'DIMPLED', null, t, sc.T.twice + 0.5, 1, '#ffd23f');
      banner(ctx, '~2x FARTHER', 360, t, sc.T.twice, '#ffd23f');
    }
  }

  function sfxPlan(S) {
    const sm = S('smooth'), la = S('layer'), di = S('dimpled'), fl = S('flight');
    sfx('sample', sm.T.at, { name: 'forceField', gain: -20, rate: 0.6 }); sfx('sample', sm.T.wake, { name: 'lowFrequency_explosion', gain: -22 });
    sfx('sample', la.T.turb, { name: 'computerNoise', gain: -26, rate: 1.4 });
    sfx('sample', di.T.at, { name: 'forceField', gain: -22, rate: 0.9 }); sfx('sample', di.T.drag, { name: 'confirmation', gain: -18 });
    sfx('whoosh', fl.T.at + 0.2, { gain: -16 }); sfx('sample', fl.T.twice - 0.3, { name: 'impactSoft_medium', gain: -18 });
    sfx('sample', fl.T.twice + 0.5, { name: 'impactPunch_heavy', gain: -16 });
    const hi = S('history'); sfx('sample', hi.T.scuffed, { name: 'impactPlate_light', gain: -18 }); sfx('sample', hi.T.further, { name: 'confirmation', gain: -18 });
    sfx('sample', S('count').T.count, { name: 'impactPunch_medium', gain: -18 });
  }

  C3KITS.golf = { build, shots, apply, overlay, sfx: sfxPlan, hdri: 'studio_small_09', lens: { bloom: 0.25, dof: 0.4 }, cues: ['wake', 'turb', 'drag', 'twice', 'scuffed', 'further', 'count'], exposure: 0.72 };
})();
