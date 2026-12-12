// "How Cats Always Land on Their Feet" (shorts/cat-landing): voxel game diorama.
// World: room   a cosy living room (planks, rug, sofa, window, plant, lamp) the cat falls into
// The cat is built as two halves that roll independently around the spine (front half with head and front legs, back
// half with back legs and tail) so the real righting reflex plays out: head turns, bend in the middle, front half tucks
// and twists while the back half stretches and barely moves, then they swap, legs out, land. Slow-motion replay with
// onion-skin ghosts, step labels, a SLOW-MO / REC chip and judges' scorecards.
'use strict';

(() => {
  const RM = v3(0, 0, 0);
  const T = {}, O = {};
  const C = { fur: 0xf08a3c, fur2: 0xd86f26, stripe: 0xb55515, belly: 0xfff0dc, pink: 0xff9db0, eye: 0x1b2a1a, green: 0x7dff8a };
  const S = 0.5;

  // ------------------------------------------------------------ the cat
  function part(v, o) { const g = new THREE.Group(); g.add(voxMesh(v, { size: S, jitter: 0.04, ...o })); return g; }
  function makeCat(o = {}) {
    const fur = (x, y, z) => (y <= -3 ? C.belly : (Math.floor(z / 2) % 2 === 0 && y >= 1 ? C.stripe : (hash(x * 3 + y * 5 + z * 7) < 0.5 ? C.fur : C.fur2)));
    const root = new THREE.Group();
    // front half (z 0..8) with head and front legs
    const front = new THREE.Group(), fv = new Vox(); fv.box(-3, -3, 0, 3, 3, 8, fur); front.add(part(fv, o));
    const head = new THREE.Group(), hv = new Vox();
    hv.box(-4, -3, 0, 4, 4, 7, (x, y, z) => (y <= -2 && z >= 5 ? C.belly : hash(x * 5 + y * 3 + z) < 0.5 ? C.fur : C.fur2));
    for (const sx of [-1, 1]) { hv.box(sx * 3 - 1, 5, 2, sx * 3 + 1, 6, 4, C.fur2); hv.set(sx * 3, 7, 3, C.fur2); hv.set(sx * 3, 5, 4, C.pink); }
    for (const sx of [-2, 2]) { hv.box(sx - (sx > 0 ? 0 : 1), 0, 8, sx + (sx > 0 ? 1 : 0), 2, 8, C.green, 1.3); hv.set(sx > 0 ? sx : sx, 1, 8, C.eye); }
    hv.set(0, -1, 8, C.pink); hv.box(-1, -2, 8, 1, -2, 8, C.belly);
    for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) hv.set(sx * (5 + k), -1 + (k === 2 ? 0 : 0), 7, 0xffffff, 0.9);
    head.add(part(hv, o)); head.position.set(0, 1 * S, 8.5 * S); front.add(head);
    const leg = () => { const v = new Vox(); v.box(-1, -8, -1, 1, 0, 1, (x, y) => (y <= -7 ? C.belly : C.fur)); return part(v, o); };
    const fl = leg(), fr = leg(); fl.position.set(-2 * S, -2.5 * S, 6 * S); fr.position.set(2 * S, -2.5 * S, 6 * S); front.add(fl, fr);
    // back half (z -9..-1) with back legs and tail
    const back = new THREE.Group(), bv = new Vox(); bv.box(-3, -3, -9, 3, 3, -1, fur); back.add(part(bv, o));
    const bl = leg(), br = leg(); bl.position.set(-2 * S, -2.5 * S, -7 * S); br.position.set(2 * S, -2.5 * S, -7 * S); back.add(bl, br);
    const tail = new THREE.Group(), tv = new Vox();
    for (let k = 0; k < 12; k++) tv.box(0, Math.round(Math.sin(k * 0.25) * 3), -k, 0, Math.round(Math.sin(k * 0.25) * 3) + 1, -k, k % 3 === 2 ? C.stripe : C.fur);
    tail.add(part(tv, o)); tail.position.set(0, 1.5 * S, -9.5 * S); back.add(tail);
    root.add(front, back);
    return { root, front, back, head, fl, fr, bl, br, tail };
  }
  // pose: { roll: [front, back], bend, head (roll), tuckF, tuckB (0 = legs out, 1 = tucked), tailWag }
  function poseCat(c, p, t) {
    c.front.rotation.set(-(p.bend || 0), 0, p.roll[0]);
    c.back.rotation.set(p.bend || 0, 0, p.roll[1]);
    c.head.rotation.set(0.15, 0, p.head || 0);
    const tf = p.tuckF ?? 0, tb = p.tuckB ?? 0;
    c.fl.rotation.set(-1.35 * tf, 0, -0.15 * (1 - tf)); c.fr.rotation.set(-1.35 * tf, 0, 0.15 * (1 - tf));
    c.bl.rotation.set(1.35 * tb, 0, -0.2 * (1 - tb)); c.br.rotation.set(1.35 * tb, 0, 0.2 * (1 - tb));
    c.tail.rotation.set(0.3 + Math.sin(t * 6) * 0.25 * (p.tailWag ?? 1), Math.sin(t * 4) * 0.5, 0);
  }

  // ------------------------------------------------------------ the room
  function buildRoom() {
    const w = world('room', new THREE.Group());
    const v = new Vox();
    v.box(-30, -2, -26, 30, -1, 26, (x, y, z) => (Math.floor((x + 40) / 4) % 2 ? (hash(z) < 0.5 ? 0xb07a4a : 0xa06c3e) : (hash(z + 3) < 0.5 ? 0xc48a56 : 0xb88050)));
    v.box(-30, 0, -26, 30, 44, -25, (x, y) => (y < 8 ? 0x9a6a50 : y === 8 ? 0xffffff : (x % 6 === 0 ? 0xd88a6a : 0xe8a07a)));
    v.box(-30, 0, -26, -29, 44, 26, (x, y, z) => (y < 8 ? 0x9a6a50 : (z % 6 === 0 ? 0xd88a6a : 0xe8a07a)));
    // rug
    for (let x = -14; x <= 14; x++) for (let z = -10; z <= 14; z++) { const d = Math.hypot(x / 14, (z - 2) / 12); if (d <= 1) v.set(x, 0, z, d > 0.85 ? 0x3d7bd9 : d > 0.6 ? 0xffd23f : d > 0.35 ? 0xff7fae : 0x7fd0ff); }
    // window with sky glow
    v.box(4, 14, -25, 22, 34, -25, (x, y) => (x === 4 || x === 22 || y === 14 || y === 34 || x === 13 || y === 24 ? 0xffffff : null));
    v.box(5, 15, -26, 21, 33, -26, (x, y) => (y > 26 ? 0xaee0ff : 0xffe2b0), 1.4);
    // sofa
    v.box(-26, 0, -22, -6, 6, -14, 0x6a5acd); v.box(-26, 6, -24, -6, 16, -22, 0x5a4abd); v.box(-27, 0, -24, -26, 10, -14, 0x5a4abd); v.box(-6, 0, -24, -5, 10, -14, 0x5a4abd);
    v.box(-24, 7, -18, -17, 9, -15, 0xffd23f); v.box(-15, 7, -18, -8, 9, -15, 0xff7fae);
    // plant + lamp + shelf
    v.box(22, 0, -20, 26, 5, -16, 0xc0603a); v.sphere(24, 10, -18, 4.5, (x, y, z) => (hash(x + y * 3 + z * 5) < 0.5 ? 0x3fae4a : 0x2e8a3a));
    v.box(-28, 0, 10, -26, 1, 12, 0x333333); v.box(-27, 1, 11, -27, 22, 11, 0x333333); v.box(-30, 22, 8, -24, 26, 14, 0xfff0c0, 1.6);
    v.box(-28, 26, -10, -26, 26, 6, 0x8a6a48); for (let i = 0; i < 6; i++) v.box(-28, 27, -9 + i * 2.5, -27, 27 + (i % 3) + 2, -8 + i * 2.5, [0xff4d6d, 0x4db8ff, 0xffd23f, 0x7dff8a][i % 4]);
    w.add(voxMesh(v));
    const lamp = new THREE.PointLight(0xffc670, 1.6, 60, 2); lamp.position.set(-26, 22, 11); w.add(lamp);
    O.cat = makeCat(); w.add(O.cat.root);
    O.ghosts = [0.3, 0.15].map((op) => { const g = makeCat({ transparent: true, opacity: op }); g.root.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.material.depthWrite = false; } }); w.add(g.root); VX.noDepth.push(g.root); return g; });
    O.dust = vxParticles(w, 40, 0xfff4d8, 1.2, 0.4);
    O.spark = vxParticles(w, 40, 0xffd23f, 2.2, 0.4);
  }

  // ------------------------------------------------------------ the righting sequence (a pure function of t)
  const TOP = 22;
  function slowPose(t) {
    const head = Math.PI * rise(t, T.head - 0.1, T.floor);
    const bend = 0.45 * rise(t, T.bends, T.middle) * fall(t, T.third - 0.3, T.down);
    const fRoll = Math.PI * (1 - rise(t, T.tucks, T.twists + 0.4));
    const bRoll = Math.PI - 0.35 * rise(t, T.tucks, T.twists + 0.4) * fall(t, T.backTuck, T.backTwists + 0.3) - (Math.PI - 0.35) * rise(t, T.backTuck - 0.1, T.backTwists + 0.4);
    const tuckF = rise(t, T.tucks - 0.3, T.tucks + 0.2) * fall(t, T.swap - 0.1, T.swap + 0.3);
    const tuckB = rise(t, T.backTuck - 0.3, T.backTuck + 0.1) * fall(t, T.third - 0.3, T.third + 0.2);
    return { roll: [fRoll, bRoll], bend, head: head - Math.PI + (Math.PI - fRoll) * 0 + (fRoll - Math.PI) * -1 * 0, tuckF, tuckB };
  }
  // head roll is relative to the front half: keep the head level with the floor once it has turned
  function headRel(p, headWorld) { return headWorld - (Math.PI - p.roll[0]) * 0; }
  function catY(t) { return lerp(TOP, 8, rise(t, T.so, T.third)); }
  function placeCat(c, t, p, y) {
    c.root.position.set(0, y + 4.6, 2); c.root.rotation.set(0, 0.5, 0);
    poseCat(c, p, t);
  }
  function fullPose(t) {
    const p = slowPose(t);
    // the head turns first (towards upright), then rides along as the front half catches up
    p.head = (Math.PI - p.roll[0]) * 0 + -(Math.PI * rise(t, T.head - 0.1, T.floor)) + (Math.PI - p.roll[0]);
    p.head = -Math.PI * rise(t, T.head - 0.1, T.floor) + (Math.PI - p.roll[0]);
    return p;
  }
  // the quick real-time drop in the hook: the same sequence squeezed into 0.9 s
  function quickPose(k, t) {
    const head = -Math.PI * smooth(clamp(k / 0.25));
    const fr = Math.PI * (1 - smooth(clamp((k - 0.15) / 0.35))), br = Math.PI * (1 - smooth(clamp((k - 0.45) / 0.35)));
    return { roll: [fr, br], bend: 0.45 * Math.sin(clamp(k / 0.85) * Math.PI), head: head + (Math.PI - fr), tuckF: Math.sin(clamp((k - 0.1) / 0.5) * Math.PI), tuckB: Math.sin(clamp((k - 0.45) / 0.45) * Math.PI) };
  }
  const UPSIDE = { roll: [Math.PI, Math.PI], bend: 0, head: 0, tuckF: 0, tuckB: 0 };
  const LANDED = { roll: [0, 0], bend: 0, head: 0, tuckF: 0, tuckB: 0 };

  VXKIT.build = () => {
    const q = (s) => cue(s);
    Object.assign(T, {
      drop: q('Drop'), upside: q('upside down'), lands: q('lands on'), feet: q('feet.'), every: q('Every time'), but: q('But that'), impossible: q('impossible'),
      falling: q('Falling'), nothing: q('nothing to push'), spin: q('spinning'), so: q('So how'), first: q('First'), head: q('head whips'), floor: q('the floor'),
      bends: q('bends'), middle: q('middle'), front: q('The front'), tucks: q('tucks'), twists: q('twists'), backHalf: q('The back half'), stretches: q('stretches'), barely: q('barely'),
      swap: q('they swap'), backTuck: q('Back legs'), backTwists: q('half twists'), third: q('third'), down: q('are down'), like: q('Like a'), gymnast: q('gymnast'), who: q('Who just'), feet2: q('feet.#3'),
    });
    buildRoom();
  };

  // ------------------------------------------------------------ scenes
  const roomBase = { world: 'room', bg: ['#c98a66', '#f0c49a'], hemi: [0xffe8d0, 0x6a4a3a, 0.72], sun: { dir: v3(0.3, 1, 0.8), color: 0xffe6c8, i: 1.9 }, shadowAt: v3(0, 0, 0), shadowR: 40, exposure: 0.74, bloom: 0.45, sat: 1.25 };
  const hookCam = (t) => camAt(RM, [30 + t * 0.4, 24, 50], [0, 19, 0]);
  const ghosts = (t, fn, on) => O.ghosts.forEach((g, i) => { g.root.visible = on; if (on) { const tt = t - (i + 1) * 0.35; placeCat(g, tt, fn(tt), catY(tt)); } });
  const slowCam = (t, d = [22, 6, 34]) => { const y = catY(t); return { pos: v3(d[0] * 1.45, y + 4.6 + d[1] * 1.3, d[2] * 1.45 + 2), look: v3(0, y + 4.6, 2), fov: 38 }; };

  VXKIT.scenes.hook = {
    frame(sc, t) {
      const d1 = T.drop + 0.15, k = clamp((t - d1) / 0.9);
      let p, y;
      if (t < d1) { p = UPSIDE; y = TOP; }
      else if (k < 1) { p = quickPose(k, t); y = lerp(TOP, 0, k * k); }
      else { p = LANDED; y = 0; }
      // "Every time": a second drop from higher
      const d2 = T.every - 0.15, k2 = clamp((t - d2) / 0.8);
      if (t > d2 - 0.3) { if (t < d2) { p = UPSIDE; y = lerp(0, TOP + 6, smooth(inv(d2 - 0.3, d2, t))); } else if (k2 < 1) { p = quickPose(k2, t); y = lerp(TOP + 6, 0, k2 * k2); } else { p = LANDED; y = 0; } }
      placeCat(O.cat, t, p, y); ghosts(t, () => UPSIDE, false);
      const land = Math.abs(t - (d1 + 0.9)) < 0.5 ? d1 + 0.9 : d2 + 0.8;
      burst(O.dust, t, land, v3(0, 0.5, 2), { speed: 14, grav: 6, life: 0.9, up: 0.1, flat: 1 });
      O.spark.userData.count(0);
      return { ...roomBase, cam: camLerp(hookCam(t), camAt(RM, [26, 12, 44], [0, 8, 0]), rise(t, T.lands, T.feet + 0.4)), focus: v3(0, y + 4, 2), aperture: 14, shake: Math.abs(t - land) < 0.15 ? 0.4 : 0 };
    },
    ui(ctx, sc, t) { slam(ctx, 'EVERY TIME', t, T.every - 0.05, { y: 540, size: 140, until: sc.T.end + 0.1 }); },
    sfx(sc, S) { S('meow', T.drop, { gain: -10 }); S('whooshDown', T.drop + 0.15); S('land', T.drop + 1.05, { gain: -8 }); S('whooshDown', T.every - 0.15); S('land', T.every + 0.65, { gain: -8 }); S('stamp', T.every, { gain: -14 }); },
    review: (sc) => [0.3, T.drop + 0.5, T.feet + 0.2, T.every + 0.2],
  };

  VXKIT.scenes.impossible = {
    frame(sc, t) {
      placeCat(O.cat, t, { ...UPSIDE, tailWag: 0.3 }, TOP + Math.sin(t * 2) * 0.6); ghosts(t, () => UPSIDE, false);
      O.dust.userData.count(0); O.spark.userData.count(0);
      const cam = camLerp(camAt(RM, [26, TOP + 9, 44], [0, TOP + 4.6, 2]), camAt(RM, [32, TOP + 12, 54], [0, TOP + 4.6, 2]), rise(t, sc.T.at, sc.T.end));
      return { ...roomBase, cam: drift(cam, t, 0.8), focus: v3(0, TOP + 4.6, 2), aperture: 12, sat: 1.0 };
    },
    ui(ctx, sc, t) {
      slam(ctx, 'IMPOSSIBLE?', t, T.impossible - 0.05, { y: 520, size: 140, color: '#ff4d6d', until: T.falling });
      badge(ctx, 'NOTHING TO PUSH', t, T.nothing - 0.05, { y: 1560, bg: '#3a3f55', edge: '#16182a', until: sc.T.end + 0.1, size: 86 });
      // spin arrows with a red cross
      const k = pop(t, T.spin - 0.1, 0.3); if (k <= 0) return;
      const [cx, cy] = project(v3(0, TOP + 4.6, 2));
      ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k);
      ctx.lineWidth = 26; ctx.strokeStyle = UI.ink; ctx.beginPath(); ctx.arc(0, 0, 230, -2.5, 0.8); ctx.stroke(); ctx.lineWidth = 14; ctx.strokeStyle = '#7ff0ff'; ctx.beginPath(); ctx.arc(0, 0, 230, -2.5, 0.8); ctx.stroke();
      ctx.lineWidth = 34; ctx.lineCap = 'round'; ctx.strokeStyle = UI.ink; ctx.beginPath(); ctx.moveTo(-150, -150); ctx.lineTo(150, 150); ctx.moveTo(150, -150); ctx.lineTo(-150, 150); ctx.stroke();
      ctx.lineWidth = 20; ctx.strokeStyle = '#ff4d5e'; ctx.stroke();
      ctx.restore();
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('buzz', T.impossible, { gain: -14 }); S('pin', T.nothing); S('buzz', T.spin, { gain: -12 }); },
    review: (sc) => [T.impossible + 0.3, T.spin + 0.4],
  };

  VXKIT.scenes.slowmo = {
    frame(sc, t) {
      const p = fullPose(t);
      placeCat(O.cat, t, p, catY(t)); ghosts(t, fullPose, true);
      O.dust.userData.count(0);
      riseField(O.spark, t, [-6, 6, -6, 10, catY(t) - 6, catY(t) + 8], 0.5, { speed: 3, size: 0.4 });
      const cam = camPath(t, [[0, slowCam(t, [24, 10, 36])], [T.head - 0.3, slowCam(t, [6, 4, 26])], [T.bends - 0.2, slowCam(t, [30, 4, 8])], [T.front - 0.2, slowCam(t, [18, 8, 26])], [T.backHalf - 0.2, slowCam(t, [-20, 6, 20])], [T.swap - 0.2, slowCam(t, [24, 12, 30])]], 0.6);
      return { ...roomBase, cam, focus: v3(0, catY(t) + 4.6, 2), aperture: 12, sat: 1.05, tint: 0xf4f0ff, vig: 0.45 };
    },
    ui(ctx, sc, t) {
      // SLOW-MO REC chip
      ctx.save(); const on = Math.floor(t * 2) % 2 === 0;
      ctx.fillStyle = 'rgba(20,16,50,0.75)'; ctx.beginPath(); ctx.roundRect(50, 170, 420, 96, 26); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = UI.ink; ctx.stroke();
      ctx.fillStyle = on ? '#ff4d5e' : '#7a2030'; ctx.beginPath(); ctx.arc(100, 218, 18, 0, TAU); ctx.fill();
      ctx.font = "400 40px 'Archivo Black'"; ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('SLOW-MO x100', 136, 220);
      ctx.restore();
      const y = 1560, o = (s, a, b, extra = {}) => badge(ctx, s, t, a, { y, until: b, size: 84, ...extra });
      o('1. HEAD FIRST', T.head - 0.1, T.bends - 0.1, { bg: '#4db8ff', edge: '#1f6fb5' });
      o('2. BEND', T.bends, T.front - 0.1, { bg: '#ffd23f', edge: '#c8901a' });
      o('3. FRONT TUCKS + TWISTS', T.tucks - 0.1, T.backHalf - 0.1, { bg: '#ff7fae', edge: '#b0476a', size: 66 });
      o('4. BACK STRETCHES', T.stretches - 0.1, T.swap - 0.1, { bg: '#8a7dff', edge: '#4b3fb5' });
      o('5. SWAP!', T.swap - 0.05, sc.T.end + 0.1, { bg: '#4dff8a', edge: '#1f9a4a', size: 110 });
      // spin arrows on each half while it twists
      const arrow = (pt, k, col) => { if (k <= 0.02) return; const [x, y2] = project(pt); ctx.save(); ctx.translate(x, y2); ctx.globalAlpha = k; ctx.lineWidth = 22; ctx.strokeStyle = UI.ink; ctx.beginPath(); ctx.arc(0, 0, 120, 0.3, 2.6); ctx.stroke(); ctx.lineWidth = 12; ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(0, 0, 120, 0.3, 2.6); ctx.stroke(); ctx.restore(); };
      const y0 = catY(t);
      arrow(v3(0, y0, 5), bump(t, T.tucks, T.twists + 0.6), '#ff7fae');
      arrow(v3(0, y0, -2), bump(t, T.backTuck, T.backTwists + 0.6), '#8a7dff');
    },
    sfx(sc, S) { S('rewind', sc.T.at - 0.1, { gain: -8 }); S('slowS', sc.T.at + 0.2, { gain: -14 }); S('pin', T.head - 0.1); S('swoosh', T.head, { gain: -12 }); S('pin', T.bends); S('pin', T.tucks - 0.1); S('swoosh', T.twists, { gain: -12 }); S('pin', T.stretches - 0.1); S('pin', T.swap - 0.05); S('swoosh', T.backTwists, { gain: -12 }); },
    review: (sc) => [T.so + 0.3, T.head + 0.4, T.middle + 0.2, T.twists + 0.3, T.barely, T.swap + 0.3, T.backTwists + 0.3],
  };

  VXKIT.scenes.land = {
    frame(sc, t) {
      const k = clamp(inv(sc.T.at, T.down + 0.1, t)), y = lerp(8, 0, k * k);
      const p = { roll: [0, 0], bend: 0.2 * (1 - k), head: 0, tuckF: 0, tuckB: 0 };
      placeCat(O.cat, t, p, y); ghosts(t, () => p, false);
      burst(O.dust, t, T.down + 0.1, v3(0, 0.5, 2), { speed: 18, grav: 6, life: 1, up: 0.1 });
      O.spark.userData.count(0);
      const cam = camLerp(camAt(RM, [20, 8, 34], [0, 6, 2]), camAt(RM, [16, 6, 28], [0, 5, 2]), rise(t, sc.T.at, sc.T.end));
      return { ...roomBase, cam, focus: v3(0, 5, 2), aperture: 14, shake: t > T.down + 0.1 && t < T.down + 0.3 ? 0.5 : 0 };
    },
    ui(ctx, sc, t) {
      chip(ctx, 'REAL TIME', '0.3 SEC', W / 2 - 200, 170, { w: 400, h: 130, size: 70, color: '#7ff0ff' });
      slam(ctx, 'FEET DOWN!', t, T.down, { y: 560, size: 140, color: '#4dff8a', until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('stamp', T.third, { gain: -12 }); S('land', T.down + 0.1, { gain: -6 }); },
    review: (sc) => [T.third + 0.3, T.down + 0.4],
  };

  VXKIT.scenes.gym = {
    frame(sc, t) {
      const pr = rise(t, sc.T.at, sc.T.at + 0.4);
      placeCat(O.cat, t, { roll: [0, 0], bend: -0.25 * pr, head: Math.sin(t * 3) * 0.15, tuckF: 0, tuckB: 0, tailWag: 2 }, 1.6 * pr);
      O.cat.front.rotation.x = 0.35 * pr; O.cat.fl.rotation.x = -2.2 * pr; O.cat.fr.rotation.x = -2.2 * pr;
      ghosts(t, () => LANDED, false); O.dust.userData.count(0);
      burst(O.spark, t, sc.T.at + 0.2, v3(0, 10, 2), { speed: 20, grav: 12, life: 1.6, up: 1.1 });
      const cam = camLerp(camAt(RM, [10, 10, 34], [0, 7, 2]), camAt(RM, [14, 12, 40], [0, 8, 2]), rise(t, sc.T.at, sc.T.end));
      return { ...roomBase, cam, focus: v3(0, 7, 2), aperture: 14, bloom: 0.7 };
    },
    ui(ctx, sc, t) {
      badge(ctx, 'FURRY GYMNAST', t, T.gymnast - 0.2, { y: 540, bg: '#ff7fae', edge: '#b0476a', until: sc.T.end + 0.1, size: 100 });
      [-1, 0, 1].forEach((i, n) => {
        const k = pop(t, T.gymnast + 0.1 + n * 0.15, 0.3); if (k <= 0) return;
        ctx.save(); ctx.translate(W / 2 + i * 260, 1560); ctx.rotate(i * 0.08); ctx.scale(k, k);
        ctx.fillStyle = UI.ink; ctx.beginPath(); ctx.roundRect(-100, -90, 200, 190, 24); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-92, -98, 184, 180, 20); ctx.fill();
        gameText(ctx, '10', 0, -8, 110, '#ff4d6d', { depth: 5 });
        ctx.restore();
      });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('cheer', T.gymnast - 0.1, { gain: -10 }); for (let n = 0; n < 3; n++) S('pin', T.gymnast + 0.1 + n * 0.15); },
    review: (sc) => [T.gymnast + 0.6],
  };

  VXKIT.scenes.end = {
    frame(sc, t) {
      const k = rise(t, sc.T.at, DURATION - 0.05);
      // the cat is lifted back up and flipped, ready for the next drop (matches the first frame)
      const lift = rise(t, T.feet2 - 0.2, DURATION - 0.15);
      const p = { roll: [Math.PI * lift, Math.PI * lift], bend: 0, head: 0, tuckF: 0, tuckB: 0 };
      placeCat(O.cat, t, p, lerp(0, TOP, lift)); ghosts(t, () => p, false); O.dust.userData.count(0); O.spark.userData.count(0);
      const cam = camLerp(camAt(RM, [16, 8, 32], [0, 5, 2]), hookCam(0), ease.inOutSine(k));
      return { ...roomBase, cam, focus: v3(0, lerp(5, TOP, lift), 2), aperture: 14 };
    },
    ui(ctx, sc, t) { badge(ctx, 'STUCK THE LANDING', t, T.who + 0.2, { y: 540, bg: '#ffd23f', edge: '#c8901a', until: DURATION + 1, size: 92 }); },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('meow', T.feet2 - 0.1, { gain: -12 }); },
    review: (sc) => [T.who + 0.4, DURATION - 0.05],
  };
})();
