// Cinema3D kit "manhole": why manhole covers are round. A golden-hour street with a round and a square hole;
// the square cover tips on edge and falls through its own diagonal, the round one can't, then rolls away.
'use strict';

(() => {
  const O = C3.obj;
  const R = 0.5, HR = 0.45, SQ = 0.9, SH = 0.8, TH = 0.06;  // cover radius, hole radius, square cover side, square hole side, thickness
  const REST_Y = Math.sqrt(R * R - HR * HR);                // an upright disc can only sink until its chord equals the hole

  function coverTexture(round, bump) {  // cast-iron casting pattern (colour or bump)
    return canvasTexture(512, 512, (g, w) => {
      g.fillStyle = bump ? '#808080' : '#4a4540'; g.fillRect(0, 0, w, w);
      const hi = bump ? '#d0d0d0' : '#6a635b', lo = bump ? '#303030' : '#2e2a26';
      g.strokeStyle = hi; g.lineWidth = 10;
      if (round) {
        for (const r of [240, 200, 90]) { g.beginPath(); g.arc(256, 256, r, 0, TAU); g.stroke(); }
        g.lineWidth = 8;
        for (let a = 0; a < 36; a++) { const t = (a / 36) * TAU; g.beginPath(); g.moveTo(256 + Math.cos(t) * 100, 256 + Math.sin(t) * 100); g.lineTo(256 + Math.cos(t) * 190, 256 + Math.sin(t) * 190); g.stroke(); }
      } else {
        g.strokeRect(20, 20, 472, 472);
        g.lineWidth = 8; for (let i = 1; i < 9; i++) { g.beginPath(); g.moveTo(20 + i * 52, 20); g.lineTo(20 + i * 52, 492); g.moveTo(20, 20 + i * 52); g.lineTo(492, 20 + i * 52); g.stroke(); }
      }
      g.fillStyle = lo; g.font = '700 54px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = bump ? '#e8e8e8' : '#7a7269'; g.fillText('SEWER', 256, 256);
    }, !bump);
  }

  function ironMat(round) {
    return new THREE.MeshStandardMaterial({ map: coverTexture(round, false), bumpMap: coverTexture(round, true), bumpScale: 0.012, metalness: 0.75, roughness: 0.5, color: 0xb0a698 });
  }

  function groundWithHole(hole) {
    const s = new THREE.Shape(); s.moveTo(-8, -8); s.lineTo(8, -8); s.lineTo(8, 8); s.lineTo(-8, 8); s.lineTo(-8, -8);
    s.holes.push(hole);
    const g = new THREE.ShapeGeometry(s, 64); g.rotateX(-Math.PI / 2);
    const uv = g.attributes.uv, p = g.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 2, p.getZ(i) / 2);
    const m = new THREE.Mesh(g, O.asphalt); m.receiveShadow = true; return m;
  }

  function build({ scene }) {
    O.sky = gradTexture([[0, '#2b3f73'], [0.45, '#e58a5a'], [0.6, '#f6c38a'], [1, '#f6c38a']]); scene.background = O.sky;
    scene.fog = new THREE.Fog(0xd99a70, 9, 22);
    O.asphalt = new THREE.MeshStandardMaterial({ map: noiseTexture(5, [58, 58, 62], 28, 512, 1), roughness: 0.85, metalness: 0 });
    O.asphalt.map.repeat.set(1, 1);
    const circ = new THREE.Path(); circ.absarc(0, 0, HR, 0, TAU, true);
    const sq = new THREE.Path(); sq.moveTo(-SH / 2, -SH / 2); sq.lineTo(-SH / 2, SH / 2); sq.lineTo(SH / 2, SH / 2); sq.lineTo(SH / 2, -SH / 2); sq.lineTo(-SH / 2, -SH / 2);
    O.gRound = groundWithHole(circ); O.gSquare = groundWithHole(sq); scene.add(O.gRound, O.gSquare);
    const concrete = new THREE.MeshBasicMaterial({ map: gradTexture([[0, '#3a3530'], [0.12, '#1c1a18'], [0.5, '#050505'], [1, '#000000']]), side: THREE.BackSide });  // unlit falloff into darkness
    O.shRound = new THREE.Mesh(new THREE.CylinderGeometry(HR, HR, 3, 48, 1, true), concrete); O.shRound.position.y = -1.5;
    O.shSquare = new THREE.Mesh(new THREE.BoxGeometry(SH, 3, SH), concrete); O.shSquare.position.y = -1.5;
    scene.add(O.shRound, O.shSquare);
    // down the shaft: a worker's hard hat at the bottom, lit by a work lamp (shaft shot only)
    O.below = new THREE.Group();
    const yellow = new THREE.MeshStandardMaterial({ color: 0xe8a200, roughness: 0.5, envMapIntensity: 0.3 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.11, 32, 16, 0, TAU, 0, Math.PI / 2), yellow);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.012, 32), yellow);
    dome.position.y = 0.006; O.below.add(dome, brim);
    O.below.position.set(0.12, -2.97, 0.1);
    const lamp = new THREE.PointLight(0xffb060, 1.1, 2.5); lamp.position.set(-0.2, -2.6, -0.2); O.below.add(lamp);
    scene.add(O.below);
    // underground cutaway: the round shaft's outside wall and the soil pushing on it from every side
    O.soil = new THREE.Group();
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(HR + 0.08, HR + 0.08, 3, 64, 1, true), new THREE.MeshStandardMaterial({ color: 0x57534b, roughness: 0.95, envMapIntensity: 0.3 }));
    tube.position.y = -1.5; O.soil.add(tube);
    O.soilArrows = [];
    for (let h = 0; h < 3; h++) for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + h * 0.2, y = -0.6 - h * 0.85, ar = arrowMesh(0xff6a10, 0.34, 0.022);
      ar.userData = { a, y }; O.soil.add(ar); O.soilArrows.push(ar);
    }
    scene.add(O.soil);
    O.earth = gradTexture([[0, '#3b2a1c'], [0.5, '#24180f'], [1, '#120c07']]);
    const steel = new THREE.MeshStandardMaterial({ color: 0x3f3b36, metalness: 0.85, roughness: 0.5 });
    O.rimRound = new THREE.Mesh(new THREE.RingGeometry(HR, R + 0.07, 64), steel); O.rimRound.rotation.x = -Math.PI / 2; O.rimRound.position.y = 0.004;
    const sqRim = new THREE.Shape(); sqRim.moveTo(-(SQ / 2 + 0.07), -(SQ / 2 + 0.07)); sqRim.lineTo(SQ / 2 + 0.07, -(SQ / 2 + 0.07)); sqRim.lineTo(SQ / 2 + 0.07, SQ / 2 + 0.07); sqRim.lineTo(-(SQ / 2 + 0.07), SQ / 2 + 0.07);
    sqRim.holes.push(sq.clone ? sq : sq);
    O.rimSquare = new THREE.Mesh(new THREE.ShapeGeometry(sqRim), steel); O.rimSquare.rotation.x = -Math.PI / 2; O.rimSquare.position.y = 0.004;
    scene.add(O.rimRound, O.rimSquare);
    // covers: the round one gets a yellow diameter bar that turns with it
    O.round = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(R, R, TH, 96), [new THREE.MeshStandardMaterial({ color: 0x3e3934, metalness: 0.8, roughness: 0.5 }), ironMat(true), ironMat(true)]);
    disc.castShadow = true; O.round.add(disc);
    O.diam = new THREE.Mesh(new THREE.BoxGeometry(2 * R, TH + 0.01, 0.025), new THREE.MeshBasicMaterial({ color: 0xffd23f, toneMapped: false })); O.round.add(O.diam);
    O.square = new THREE.Mesh(new THREE.BoxGeometry(SQ, TH, SQ), [...Array(2).fill(new THREE.MeshStandardMaterial({ color: 0x3e3934, metalness: 0.8, roughness: 0.5 })), ironMat(false), ironMat(false),
      ...Array(2).fill(new THREE.MeshStandardMaterial({ color: 0x3e3934, metalness: 0.8, roughness: 0.5 }))]);
    O.square.castShadow = true; O.square.rotation.order = 'YXZ'; O.round.rotation.order = 'YXZ';
    scene.add(O.round, O.square);
    // the square hole's diagonal, drawn as a glowing bar
    O.diag = new THREE.Mesh(new THREE.BoxGeometry(SH * Math.SQRT2, 0.012, 0.03), new THREE.MeshBasicMaterial({ color: 0xffd23f, toneMapped: false }));
    O.diag.rotation.y = Math.PI / 4; O.diag.position.y = 0.012; scene.add(O.diag);
    // street dressing: lane line, kerb, a cone
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 16), new THREE.MeshStandardMaterial({ color: 0xf2c230, roughness: 0.7 }));
    line.rotation.x = -Math.PI / 2; line.position.set(-1.6, 0.003, 0); scene.add(line);
    const kerb = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.18, 16), new THREE.MeshStandardMaterial({ color: 0x6f6a63, roughness: 0.95 })); kerb.position.set(3.6, 0.09, 0); kerb.receiveShadow = true; scene.add(kerb);
    const cone = new THREE.Group();
    const orange = new THREE.MeshStandardMaterial({ color: 0xff5a0a, roughness: 0.75, envMapIntensity: 0.25 });
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.55, 32), orange); c1.position.y = 0.3; c1.castShadow = true;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.115, 0.08, 32), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })); band.position.y = 0.33;
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 0.4), orange); base.position.y = 0.02;
    cone.add(c1, band, base); cone.position.set(-0.9, 0, -1.1); scene.add(cone);
    scene.add(new THREE.HemisphereLight(0x9fb8ff, 0x5a4636, 0.6));
    const sun = new THREE.DirectionalLight(0xffc48a, 1.7); sun.position.set(-4, 3, 2.5); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 15 }); scene.add(sun);
  }

  // cover poses. Returns { y, rx, ry, rz } for a cover animated over the shot's local time lt
  const lift = (lt, a, b, h = 0.9) => h * ease.inOut(prog(lt, a, b));
  const shots = {
    intro: (sc, t, u) => ({ cam: camPath({ pos: v3(2.6, 2.6, 3.6), look: v3(0, 0, 0), fov: 44 }, { pos: v3(0.8, 0.55, 1.35), look: v3(0, 0, 0), fov: 38 }, ease.outQuint(clamp((t - sc.T.at) / 1.6))),  // hook: a fast swooping push-in
      shape: 'round', cover: { y: 0.01 } }),
    square: (sc, t, u) => { const lt = t - sc.T.at;
      return { cam: camPath({ pos: v3(1.0, 1.6, 1.9), look: v3(0, 0, 0), fov: 40 }, { pos: v3(0.8, 1.35, 1.55), look: v3(0, 0.1, 0), fov: 40 }, ease.inOut(u)),
        shape: 'square', cover: { y: 0.01 + lift(lt, 0.4, 1.4, 0.25) } }; },
    tip: (sc, t, u) => { const lt = t - sc.T.at, drop = prog(lt, 2.7, 3.5, ease.in);
      return { cam: camPath({ pos: v3(2.0, 1.9, 2.1), look: v3(0, 0.35, 0), fov: 40 }, { pos: v3(1.6, 1.5, 1.8), look: v3(0, -0.2, 0), fov: 42 }, ease.inOut(u)),
        shape: 'square', diag: t > sc.T.diag - 0.2 ? prog(t, sc.T.diag - 0.2, sc.T.diag + 0.2) : 0, fell: drop > 0.6,
        cover: { y: 0.26 + lift(lt, 0, 0.6, 0.64) - drop * 3.2, rx: (Math.PI / 2) * ease.inOut(prog(lt, 0.3, 1.1)), ry: (Math.PI / 4) * ease.inOut(prog(lt, 1.2, 2.1)) } }; },
    circle: (sc, t, u) => { const lt = t - sc.T.at, dn = prog(t, sc.T.never, sc.T.never + 0.45, ease.in);
      const y = lerp(0.03 + lift(lt, 0, 0.6, 0.9), REST_Y, dn) + (dn >= 1 ? Math.abs(Math.sin((t - sc.T.never - 0.45) * 14)) * 0.05 * Math.exp(-(t - sc.T.never - 0.45) * 5) : 0);
      return { cam: camPath({ pos: v3(1.9, 1.3, 2.1), look: v3(0, 0.35, 0), fov: 40 }, { pos: v3(1.5, 0.8, 1.7), look: v3(0, 0.2, 0), fov: 40 }, ease.inOut(u)),
        shape: 'round', same: lt > 1.0, stuck: dn >= 1,
        cover: { y, rx: (Math.PI / 2) * ease.inOut(prog(lt, 0.3, 1.0)), ry: 0.6 * Math.sin(lt * 1.2), rz: lt > 1 ? (lt - 1) * 1.6 * (1 - dn) + 0 : 0 } }; },
    shaft: (sc, t, u) => { const lt = t - sc.T.at, fall = prog(lt, 0.1, 1.3, ease.in);
      return { cam: camPath({ pos: v3(0.25, 2.3, 0.45), look: v3(0, -2.6, 0), fov: 42 }, { pos: v3(0.15, 1.7, 0.3), look: v3(0, -2.7, 0), fov: 40 }, ease.inOut(u)),
        shape: 'square', shaft: true, landed: fall >= 1,
        cover: { y: lerp(0.4, -2.52, fall), rx: Math.PI / 2, ry: Math.PI / 4 + fall * 0.3, rz: fall >= 1 ? 0.25 : 0 } }; },
    align: (sc, t, u) => { const lt = t - sc.T.at, dn = prog(lt, 0.2, 1.5, ease.inOut);
      return { cam: camPath({ pos: v3(1.4, 1.2, 1.7), look: v3(0, 0.2, 0), fov: 40 }, { pos: v3(1.1, 0.9, 1.4), look: v3(0, 0.1, 0), fov: 40 }, ease.inOut(u)),
        shape: 'round', seated: dn >= 1, cover: { y: lerp(0.8, 0.01, dn), ry: (1 - dn) * 7 + lt * 0.2 } }; },
    soil: (sc, t, u) => ({ cam: camPath({ pos: v3(2.7, 0.2, 2.9), look: v3(0, -1.4, 0), fov: 40 }, { pos: v3(2.3, -0.1, 2.5), look: v3(0, -1.45, 0), fov: 40 }, ease.inOut(u)),
      shape: 'round', soil: prog(t, sc.T.at + 0.2, sc.T.at + 0.8), cover: { y: 0.01 } }),
    roll: (sc, t, u) => { const lt = t - sc.T.at, x = -0.3 + lt * 1.1;
      return { cam: { pos: v3(x + 0.5, 0.75, 2.2), look: v3(x + 0.35, 0.35, 0), fov: 40 },
        shape: 'round', cover: { x, y: R, rx: Math.PI / 2, rz: -x / R } }; },
  };

  function apply(st, t) {
    const round = st.shape === 'round';
    O.gRound.visible = O.shRound.visible = O.rimRound.visible = O.round.visible = round;
    O.gSquare.visible = O.shSquare.visible = O.rimSquare.visible = O.square.visible = !round;
    const c = st.cover, obj = round ? O.round : O.square;
    obj.position.set(c.x || 0, c.y, 0); obj.rotation.set(c.rx || 0, c.ry || 0, c.rz || 0);
    O.diam.visible = !!st.same;
    O.below.visible = !!st.shaft;
    const soil = st.soil !== undefined;  // cutaway: street and sky go away, the shaft's outside and the soil forces appear
    O.soil.visible = soil; C3.scene.background = soil ? O.earth : O.sky;
    if (soil) {
      O.gRound.visible = O.rimRound.visible = O.round.visible = O.shRound.visible = false;
      O.soilArrows.forEach((ar, i) => {
        const r0 = HR + 0.08 + 0.42 - 0.06 * Math.sin(t * 5 + i), { a, y } = ar.userData;
        ar.position.set(Math.cos(a) * r0, y, Math.sin(a) * r0); ar.lookAt(0, y, 0); ar.scale.setScalar(Math.max(0.01, st.soil));
      });
    }
    O.diag.visible = !round && (st.diag || 0) > 0; O.diag.scale.set(Math.max(0.001, st.diag || 0), 1, 1);
  }

  function overlay(ctx, sc, st, t) {
    if (sc.type === 'square') label3d(ctx, v3(0.35, 0.1, 0.35), 'SQUARE COVER', null, t, sc.T.at + 0.3, 1);
    if (sc.type === 'tip') {
      if (st.diag > 0) label3d(ctx, v3(-0.3, 0.02, 0.3), 'DIAGONAL', 'longer than the cover is wide', t, sc.T.diag, -1, '#ffd23f');
      if (st.fell) banner(ctx, 'FALLS IN', 560, t, sc.T.at + 3.1, '#ff5a4a');
    }
    if (sc.type === 'shaft') {
      label3d(ctx, v3(0.15, O.square.position.y + 0.3, 0), 'HEAVY IRON', null, t, sc.T.at + 0.3, 1, '#ff6b5a');
      if (st.landed) label3d(ctx, v3(0.12, -2.9, 0.1), 'WORKERS BELOW', null, t, sc.T.at + 1.4, -1, '#ffd23f');
      if (st.landed) banner(ctx, 'DANGER', 560, t, sc.T.at + 1.35, '#ff5a4a');
    }
    if (sc.type === 'align' && st.seated) banner(ctx, 'NO LINING UP', 560, t, sc.T.at + 1.5, '#5dff9e');
    if (sc.type === 'soil') label3d(ctx, v3(HR + 0.5, -0.6, 0), 'SOIL PUSHES IN EVENLY', 'a circle spreads the load', t, sc.T.at + 0.6, 1, '#ffb070');
    if (sc.type === 'circle') {
      if (st.same && !st.stuck) label3d(ctx, v3(0.2, O.round.position.y, 0.05), 'SAME WIDTH', 'in every direction', t, sc.T.at + 1.0, 1, '#ffd23f');
      if (st.stuck) banner(ctx, "CAN'T FALL IN", 560, t, sc.T.never + 0.45, '#5dff9e');
    }
  }

  function sfxPlan(S) {
    const sq = S('square'), tip = S('tip'), ci = S('circle'), ro = S('roll');
    sfx('sample', sq.T.at + 0.4, { name: 'impactMetal_light', gain: -16 });
    sfx('sample', tip.T.at + 0.3, { name: 'impactMetal_light', gain: -18, rate: 0.8 });
    sfx('sample', tip.T.diag, { name: 'select', gain: -16 });
    sfx('whooshDown', tip.T.at + 2.7, { dur: 0.8, gain: -14 });
    sfx('sample', tip.T.at + 3.6, { name: 'impactMetal_heavy', gain: -20, verb: 0.6 });
    sfx('sample', ci.T.at + 0.3, { name: 'impactMetal_light', gain: -18, rate: 0.9 });
    sfx('sample', ci.T.never + 0.45, { name: 'impactBell_heavy', gain: -14 });
    sfx('sample', ci.T.never + 0.5, { name: 'confirmation', gain: -18 });
    const sh = S('shaft'); sfx('whooshDown', sh.T.at + 0.1, { dur: 1.2, gain: -14 }); sfx('sample', sh.T.at + 1.35, { name: 'impactMetal_heavy', gain: -14, verb: 0.8 });
    sfx('sample', sh.T.at + 1.4, { name: 'error', gain: -18 });
    const al = S('align'); sfx('sample', al.T.at + 1.5, { name: 'impactMetal_light', gain: -14 }); sfx('sample', al.T.at + 1.55, { name: 'confirmation', gain: -18 });
    const so = S('soil'); sfx('sample', so.T.at + 0.2, { name: 'lowFrequency_explosion', gain: -24 });
    for (let x = ro.T.at; x < ro.T.end; x += 0.28) sfx('sample', x, { name: 'impactMetal_light', gain: -28, rate: 0.7 });
  }

  C3KITS.manhole = { build, shots, apply, overlay, sfx: sfxPlan, cues: ['diag', 'never'], hdri: 'venice_sunset', shadows: true, exposure: 0.85 };
})();
