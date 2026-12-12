// "Why You Can't Tickle Yourself" (shorts/tickle-self): voxel game diorama.
// Worlds: room   a kid's bedroom: the kid, a friend who tickles, a table with a joystick-driven robot arm holding a feather
//         brain  a giant voxel brain (folded cerebrum, striped cerebellum, brain stem) where a glowing "copy of the plan"
//                flies from the motor strip to the cerebellum, a prediction bubble appears, and a dimmer turns the feeling down;
//                red alarms when the touch can't be predicted
// HUD: a TICKLE meter. "HA" bubbles float up when the kid laughs.
'use strict';

(() => {
  const RM = v3(0, 0, 0), BR = v3(400, 0, 0);
  const T = {}, O = {};

  // ------------------------------------------------------------ worlds
  function buildRoom() {
    const w = world('room', new THREE.Group());
    const v = new Vox();
    v.box(-34, -2, -24, 34, -1, 26, (x, y, z) => ((Math.floor(x / 3) + Math.floor(z / 3)) % 2 ? 0x8fd0ff : 0x7ac0f0));
    v.box(-34, 0, -24, 34, 40, -23, (x, y) => (y % 8 === 0 ? 0xffe9a8 : (x + y) % 10 === 0 ? 0xffd0e8 : 0xffc4dc));
    v.box(-34, 0, -24, -33, 40, 26, (x, y, z) => ((z + y) % 10 === 0 ? 0xffd0e8 : 0xffb8d4));
    // bed
    v.box(-30, 0, -22, -12, 5, -6, 0xffffff); v.box(-30, 6, -22, -12, 7, -6, 0x6a5acd); v.box(-30, 0, -23, -12, 12, -22, 0x8a6a48); v.box(-28, 6, -21, -22, 8, -17, 0xffffff);
    // posters + shelf of toys
    v.box(4, 14, -23, 14, 26, -23, (x, y) => (y > 22 ? 0xff4d6d : y > 18 ? 0xffd23f : 0x4db8ff)); v.box(18, 18, -23, 28, 28, -23, (x, y) => ((x + y) % 4 ? 0x7dff8a : 0x2fd16a));
    v.box(-32, 20, -14, -33, 20, 4, 0x8a6a48); v.box(-32, 21, -12, -31, 23, -10, 0xff4d6d); v.box(-32, 21, -6, -31, 24, -4, 0xffd23f); v.box(-32, 21, 0, -31, 22, 2, 0x4dd7ff);
    // table for the robot test
    v.box(8, 0, 4, 9, 9, 5, 0x8a6a48); v.box(28, 0, 4, 29, 9, 5, 0x8a6a48); v.box(8, 0, 16, 9, 9, 17, 0x8a6a48); v.box(28, 0, 16, 29, 9, 17, 0x8a6a48); v.box(7, 10, 3, 30, 10, 18, 0xc48a56);
    w.add(voxMesh(v));
    // kid + friend
    O.kid = voxChar({ size: 0.5, shirt: 0xffd23f, pants: 0x3d7bd9, hair: 0x5a3a20, skin: 0xf2c29b });
    O.kid.root.position.set(-4, 0, 6); w.add(O.kid.root);
    O.friend = voxChar({ size: 0.5, shirt: 0x7dff8a, pants: 0x2e3550, hair: 0x1a1a1a, skin: 0xc68b5f, hat: (h) => h.box(-4, 8, -4, 3, 8, 3, 0x1a1a1a) });
    w.add(O.friend.root);
    // robot arm on the table: base, two segments, feather; joystick
    const rb = new Vox(); rb.box(-2, 0, -2, 2, 2, 2, 0x9aa3b8); rb.box(-1, 3, -1, 1, 3, 1, 0x4dd7ff, 1.4);
    O.robot = new THREE.Group(); O.robot.add(voxMesh(rb, { size: 0.6, metal: 0.4, rough: 0.4 })); O.robot.position.set(24, 11, 10); w.add(O.robot);
    const s1 = new Vox(); s1.box(-1, 0, -1, 1, 10, 1, (x, y) => (y % 5 === 4 ? 0xff7a2f : 0xd8dde6)); O.seg1 = new THREE.Group(); O.seg1.add(voxMesh(s1, { size: 0.6, metal: 0.3, rough: 0.4 })); O.seg1.position.y = 2.4; O.robot.add(O.seg1);
    const s2 = new Vox(); s2.box(-1, 0, -1, 1, 9, 1, (x, y) => (y % 5 === 4 ? 0xff7a2f : 0xd8dde6)); for (let k = 0; k < 8; k++) s2.box(-k % 2, 10 + k, 0, 1 + (k < 4 ? k % 2 : 0), 10 + k, 0, k > 5 ? 0xff9ad0 : 0xffffff, 0.5);
    O.seg2 = new THREE.Group(); O.seg2.add(voxMesh(s2, { size: 0.6 })); O.seg2.position.y = 6.6; O.seg1.add(O.seg2);
    const js = new Vox(); js.box(-2, 0, -2, 2, 1, 2, 0x2e3550); js.box(0, 2, 0, 0, 5, 0, 0x9aa3b8); js.sphere(0, 6, 0, 1.3, 0xff4d6d, 0.6);
    O.stick = new THREE.Group(); O.stick.add(voxMesh(js, { size: 0.6 })); O.stick.position.set(12, 11, 12); w.add(O.stick);
    O.sparks = vxParticles(w, 40, 0xffd23f, 2, 0.4);
  }
  function buildBrain() {
    const w = world('brain', new THREE.Group()); w.position.copy(BR);
    const v = new Vox();
    // cerebrum: an ellipsoid with folds (gyri) as alternating stripes; front is +x
    const A = 26, B = 19, Cz = 16;
    for (let x = -A; x <= A; x++) for (let y = -6; y <= B; y++) for (let z = -Cz; z <= Cz; z++) {
      const e = (x / A) ** 2 + (y / B) ** 2 + (z / Cz) ** 2; if (e > 1) continue;
      if (e < 0.8 && Math.abs(z) < Cz - 2) continue;    // hollow inside
      if (Math.abs(z) < 0.6 && y > 6) continue;            // the split between the halves
      const f = Math.sin(x * 0.55 + Math.sin(y * 0.4) * 2.5) + Math.sin(y * 0.6 + z * 0.3);
      v.set(x, y, z, f > 0.6 ? 0xd85a8a : f > -0.4 ? 0xff8ab8 : 0xffa8cc);
    }
    // motor strip (glows when the plan is sent)
    for (let y = 4; y <= B; y++) for (let z = -Cz; z <= Cz; z++) for (let x = 1; x <= 3; x++) { const e = (x / A) ** 2 + (y / B) ** 2 + (z / Cz) ** 2; if (e <= 1 && e > 0.85) v.set(x, y, z, 0xffd23f, 0); }
    // cerebellum: striped lobe at the back-bottom; brain stem
    const cb = new Vox();
    for (let x = -26; x <= -10; x++) for (let y = -16; y <= -4; y++) for (let z = -13; z <= 13; z++) {
      const e = ((x + 18) / 9) ** 2 + ((y + 10) / 7) ** 2 + (z / 13) ** 2; if (e > 1) continue;
      cb.set(x, y, z, y % 2 ? 0xa64dd8 : 0xc77dff);
    }
    v.box(-8, -22, -4, -2, -5, 4, (x, y) => (y % 3 ? 0xff9ec4 : 0xe07aa8));
    w.add(voxMesh(v)); O.cereb = voxMesh(cb); w.add(O.cereb);
    O.cerebLight = new THREE.PointLight(0xc77dff, 0, 60, 1.6); O.cerebLight.position.set(-18, -8, 18); w.add(O.cerebLight);
    O.alarm = new THREE.PointLight(0xff2040, 0, 120, 1.4); O.alarm.position.set(0, 10, 30); w.add(O.alarm);
    // the plan packet + its trail, neurons sparkling
    const pk = new Vox(); pk.box(-2, -1, -1, 2, 1, 1, 0xfff4b0, 2.2); pk.box(-1, 2, 0, 1, 2, 0, 0xfff4b0, 2.2);
    O.packet = voxMesh(pk, { size: 0.8 }); w.add(O.packet);
    O.trail = vxParticles(w, 50, 0xffe066, 2, 0.5);
    O.neur = vxParticles(w, 120, 0xffffff, 1.6, 0.35);
    O.glitch = vxParticles(w, 60, 0xff2040, 2.5, 0.8);
  }

  // ------------------------------------------------------------ timeline
  function tickleK(t) {
    let k = 0.05 + 0.04 * Math.sin(t * 9);
    k = lerp(k, 1, rise(t, T.fingers - 0.2, T.fingers + 0.6) * fall(t, T.but - 0.3, T.but + 0.2));
    k = lerp(k, 1, rise(t, T.breaks - 0.1, T.breaks + 0.5));
    return clamp(k);
  }
  const laughK = (t) => clamp((tickleK(t) - 0.3) / 0.7);
  function packetPos(t) {   // motor strip (top) -> cerebellum (back-bottom) along an arc
    const k = smooth(inv(T.sends - 0.1, T.cereb + 0.1, t));
    const a = v3(2, 18, 6), b = v3(-18, -8, 8), m = v3(-14, 14, 18);
    const p = a.clone().lerp(m, k).lerp(m.clone().lerp(b, k), k);
    return { p, k };
  }

  // ------------------------------------------------------------ per frame
  function animKid(t, mode) {
    const K = O.kid, L = laughK(t), sh = L * Math.sin(t * 30) * 0.12;
    K.root.position.set(-4, L * Math.abs(Math.sin(t * 14)) * 0.8, 6); K.root.rotation.set(0, 0.2, sh);
    if (mode === 'self') { const wg = Math.sin(t * 22) * 0.18; K.pose({ armL: [-0.4 + wg, 0, -0.9], armR: [-0.4 - wg, 0, 0.9], head: [0.05, 0, 0] }); }
    else if (mode === 'laugh') K.pose({ armL: [-0.3, 0, -0.5 - L * 0.6], armR: [-0.3, 0, 0.5 + L * 0.6], open: L > 0.3, head: [-0.25 * L, Math.sin(t * 12) * 0.2 * L, 0], body: [0, 0, sh] });
    else if (mode === 'robot') K.pose({ armL: [-1.25, 0.2, 0.1], armR: [-1.15, -0.1, -0.1 + Math.sin(t * 3) * 0.05], open: L > 0.3, head: [0.3 - 0.4 * L, -0.4, 0] });
    else K.pose({});
  }
  function animFriend(t, on) {
    const F = O.friend; F.root.visible = on;
    if (!on) return;
    const k = rise(t, T.someone - 0.2, T.fingers);
    F.root.position.set(lerp(-26, -10, k), 0, lerp(-6, 4, k)); F.root.rotation.y = lerp(1.2, 1.3, k);
    const wg = Math.sin(t * 24) * 0.25;
    F.walk(t * 10, 1 - k, { armL: [-1.4 + wg, 0.3, -0.1], armR: [-1.4 - wg, -0.3, 0.1], open: true });
  }
  function animRobot(t, on) {
    O.robot.visible = on; O.stick.visible = on;
    // the feather follows the joystick, with a delay once the cheat is switched on
    const delay = 0.2 * rise(t, T.delay - 0.1, T.delay + 0.2);
    const inp = (tt) => Math.sin(tt * 7) * 0.5;
    const out = inp(t - delay);
    O.stick.rotation.set(inp(t) * 0.6, 0, 0);
    O.seg1.rotation.set(0, 0, 0.9 + out * 0.15); O.seg2.rotation.set(0, 0, 1.3 + out * 0.4);
    if (t > T.breaks && t < T.breaks + 1.4) riseField(O.sparks, t, [3, 6, 8, 12, 12, 18], 1, { speed: 6, size: 0.5 }); else O.sparks.userData.count(0);
  }
  function animBrain(t, o = {}) {
    const pk = packetPos(t);
    O.packet.visible = pk.k > 0 && pk.k < 1 && !o.noPacket; O.packet.position.copy(pk.p); O.packet.rotation.set(t * 3, t * 2, 0);
    for (let i = 0; i < 50; i++) { const kk = clamp(pk.k - i * 0.008); const q = packetPos(lerp(T.sends - 0.1, T.cereb + 0.1, kk)).p; O.trail.userData.put(i, [q.x, q.y, q.z], [0, 0, 0], (1 - i / 50) * 0.9); }
    O.trail.userData.count(pk.k > 0 && pk.k < 1.01 && !o.noPacket ? 50 : 0);
    riseField(O.neur, t, [-24, 24, -14, 14, -4, 20], 1, { speed: 2, size: 0.35, wobble: 3 });
    const glow = rise(t, T.cereb - 0.2, T.cereb + 0.2) * (o.cerebOn ?? 1);
    O.cereb.userData.solid.material.emissive = new THREE.Color(0xc77dff); O.cereb.userData.solid.material.emissiveIntensity = glow * 0.35;
    O.cerebLight.intensity = glow * 3;
    const al = o.alarm ? (Math.floor(t * 6) % 2 ? 1 : 0.2) : 0;
    O.alarm.intensity = al * 14;
    if (o.alarm) { for (let i = 0; i < 60; i++) { const lt = ((t * 1.5 + H1(i, 1)) % 1); O.glitch.userData.put(i, [-18 + (H1(i, 2) - 0.5) * 16, -8 + lt * 14, 8 + (H1(i, 3) - 0.5) * 18], [t * 3 + i, 0, 0], (1 - lt) * 1.2); } O.glitch.userData.count(60); }
    else O.glitch.userData.count(0);
  }

  VXKIT.build = () => {
    const q = (s) => cue(s);
    Object.assign(T, {
      cant: q("can't tickle"), tryIt: q('Try it'), nothing: q('Nothing'), why: q("Here's why"), every: q('Every time'), move: q('move'), sends: q('sends'), copy: q('copy'),
      spot: q('spot'), cereb: q('cerebellum'), predicts: q('predicts'), feel: q('feel'), turns: q('turns it down'), surprise: q('No surprise'), noTickle: q('no tickle'),
      someone: q("Someone else's"), fingers: q('fingers'), cantPredict: q('predict them'), freaks: q('freaks'), laugh: q('you laugh'), but: q('But scientists'), cheat: q('cheat'),
      robot: q('robot'), oneHand: q('one hand'), other: q('the other'), delay: q('tiny delay'), fifth: q('fifth'), breaks: q('breaks'), now: q('Now you can'), yourself: q('tickle yourself#2'),
    });
    buildRoom(); buildBrain();
  };

  // ------------------------------------------------------------ HUD: tickle meter + HA bubbles
  VXKIT.hud = (ctx, st, t) => {
    const h = st.hud; if (!h || h.show <= 0.01) return;
    ctx.save(); ctx.globalAlpha = h.show;
    const k = tickleK(t), x = 50, y = 170, w = 980;
    ctx.fillStyle = 'rgba(20,16,50,0.75)'; ctx.beginPath(); ctx.roundRect(x, y, w, 96, 30); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = UI.ink; ctx.stroke();
    ctx.font = "400 36px 'Archivo Black'"; ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('TICKLE', x + 26, y + 50);
    const bx = x + 210, bw = w - 240;
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.roundRect(bx, y + 22, bw, 54, 18); ctx.fill();
    const g = ctx.createLinearGradient(bx, 0, bx + bw, 0); g.addColorStop(0, '#7ff0ff'); g.addColorStop(0.5, '#ffd23f'); g.addColorStop(1, '#ff4d6d');
    ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(bx, y + 22, Math.max(18, bw * k), 54, 18); ctx.fill();
    ctx.restore();
    // HA HA bubbles from the kid's head
    const L = laughK(t); if (L > 0.2 && h.ha !== false) {
      const head = O.kid.head.localToWorld(v3(0, 4, 0));
      for (let i = 0; i < 6; i++) {
        const lt = ((t * 0.9 + i / 6) % 1), [px, py, pz] = project(head); if (pz > 1) continue;
        ctx.save(); ctx.globalAlpha = L * Math.sin(lt * Math.PI); ctx.translate(px + (i % 2 ? 1 : -1) * (80 + lt * 160), py - 60 - lt * 380); ctx.rotate((i % 2 ? 1 : -1) * 0.2);
        gameText(ctx, 'HA', 0, 0, 70 + (i % 3) * 14, ['#ffd23f', '#ff7fae', '#7ff0ff'][i % 3], { depth: 4 }); ctx.restore();
      }
    }
  };

  // ------------------------------------------------------------ scenes
  const roomBase = { world: 'room', bg: ['#ffb8d4', '#ffe0ec'], hemi: [0xfff0f8, 0x6a5a7a, 0.85], sun: { dir: v3(0.4, 1, 0.8), color: 0xfff0dc, i: 1.8 }, shadowAt: v3(0, 0, 0), shadowR: 40, exposure: 0.7, bloom: 0.45, sat: 1.2 };
  const brainBase = { world: 'brain', bg: ['#1a0f3a', '#4a1f6a'], bgGlow: 0.4, hemi: [0xffd8f0, 0x40205a, 0.8], sun: { dir: v3(0.3, 1, 0.9), color: 0xfff0f8, i: 1.9 }, shadowAt: BR, shadowR: 40, exposure: 0.72, bloom: 0.5, bloomThr: 1.1 };
  const kidCam = (d = [10, 10, 30], l = [0, 9, 0]) => camAt(RM, [-4 + d[0], d[1], 6 + d[2]], [-4 + l[0], l[1], 6 + l[2]]);
  const hookCam = (t) => kidCam([16 + t * 0.3, 14, 40], [0, 9, 0]);

  VXKIT.scenes.hook = {
    frame(sc, t) {
      animKid(t, 'self'); animFriend(t, false); animRobot(t, false);
      const cam = camLerp(hookCam(t), kidCam([6, 12, 22], [0, 11, 0]), rise(t, T.tryIt - 0.2, T.nothing));
      return { ...roomBase, cam, focus: at(RM, -4, 10, 6), aperture: 14, hud: { show: rise(t, T.tryIt - 0.3, T.tryIt) } };
    },
    ui(ctx, sc, t) {
      slam(ctx, "CAN'T", t, T.cant - 0.05, { y: 560, size: 170, color: '#ff4d6d', until: T.tryIt });
      badge(ctx, 'TRY IT...', t, T.tryIt, { y: 560, bg: '#ffd23f', edge: '#c8901a', until: T.nothing - 0.05, size: 100 });
      slam(ctx, 'NOTHING.', t, T.nothing, { y: 560, size: 150, color: '#ffffff', until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('stamp', T.cant, { gain: -12 }); S('tickleS', T.tryIt, { gain: -14 }); S('cricket', T.nothing + 0.05, { gain: -10 }); S('whooshDown', T.why); },
    review: (sc) => [0.6, T.tryIt + 0.3, T.nothing + 0.3],
  };

  VXKIT.scenes.brain = {
    frame(sc, t) {
      animBrain(t);
      const pk = packetPos(t);
      let cam = camPath(t, [[0, camAt(BR, [50, 34, 150], [0, 2, 0])], [T.sends - 0.2, camAt(BR, [24, 40, 120], [-6, 6, 0])], [T.cereb - 0.4, camAt(BR, [-24, -6, 92], [-16, -6, 6])], [T.turns - 0.3, camAt(BR, [-10, 4, 108], [-12, -2, 6])]]);
      return { ...brainBase, cam: drift(cam, t, 0.8), focus: pk.k > 0 && pk.k < 1 ? BR.clone().add(pk.p) : at(BR, -14, -4, 6), aperture: 10 };
    },
    ui(ctx, sc, t) {
      pin3d(ctx, at(BR, 2, 18, 6), 'MOVE PLAN', t, T.every + 0.3, { side: 1, dx: 60, dy: -150, color: '#ffd23f', until: T.sends });
      badge(ctx, 'COPY OF THE PLAN', t, T.copy - 0.1, { y: 540, bg: '#ffd23f', edge: '#c8901a', until: T.cereb - 0.1, size: 86 });
      pin3d(ctx, at(BR, -18, -6, 13), 'CEREBELLUM', t, T.cereb, { side: 1, dx: 60, dy: -200, color: '#c77dff', until: sc.T.end + 0.1 });
      // prediction bubble: a hand icon
      const pk = pop(t, T.predicts, 0.3) * (1 - prog(t, T.turns - 0.1, T.turns + 0.1));
      if (pk > 0) { const [x, y] = project(at(BR, -18, 4, 10)); ctx.save(); ctx.translate(x - 120, y - 300); ctx.scale(pk, pk); ctx.fillStyle = UI.ink; ctx.beginPath(); ctx.roundRect(-210, -90, 420, 180, 50); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(-200, -100, 400, 180, 46); ctx.fill(); ctx.font = "400 44px 'Archivo Black'"; ctx.fillStyle = UI.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('PREDICTED:', 0, -40); ctx.fillStyle = '#a64dd8'; ctx.fillText('MY OWN HAND', 0, 20); ctx.restore(); }
      // the dimmer knob turning the feeling down
      const dk = pop(t, T.turns - 0.15, 0.3); if (dk > 0) {
        const ang = lerp(1.2, -2.0, rise(t, T.turns, T.turns + 0.6));
        ctx.save(); ctx.translate(W / 2, 520); ctx.scale(dk, dk);
        ctx.fillStyle = UI.ink; ctx.beginPath(); ctx.arc(0, 8, 130, 0, TAU); ctx.fill(); ctx.fillStyle = '#3a3f55'; ctx.beginPath(); ctx.arc(0, 0, 124, 0, TAU); ctx.fill();
        ctx.fillStyle = '#c77dff'; ctx.beginPath(); ctx.arc(0, 0, 96, 0, TAU); ctx.fill();
        ctx.rotate(ang); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(-10, -92, 20, 60, 8); ctx.fill(); ctx.restore();
        gameText(ctx, 'FEELING', W / 2, 700, 54, '#fff', { depth: 3 });
      }
      badge(ctx, 'NO SURPRISE = NO TICKLE', t, T.surprise, { y: 1560, bg: '#3a3f55', edge: '#16182a', until: sc.T.end + 0.1, size: 70 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('pin', T.every + 0.3); S('zap', T.sends, { gain: -10 }); S('fly', T.sends + 0.1, { gain: -12 }); S('ding', T.cereb, { gain: -10 }); S('pin', T.predicts); S('knob', T.turns, { gain: -8 }); S('stamp', T.surprise, { gain: -14 }); },
    review: (sc) => [T.copy + 0.3, T.cereb + 0.3, T.predicts + 0.4, T.turns + 0.5, T.noTickle + 0.2],
  };

  VXKIT.scenes.other = {
    frame(sc, t) {
      animKid(t, 'laugh'); animFriend(t, true); animRobot(t, false);
      const cam = camLerp(kidCam([18, 12, 34], [-3, 9, 0]), kidCam([10, 11, 26], [-2, 10, 0]), rise(t, sc.T.at, sc.T.end));
      return { ...roomBase, cam, focus: at(RM, -6, 10, 6), aperture: 14, shake: laughK(t) * 0.3, hud: { show: 1 } };
    },
    ui(ctx, sc, t) { badge(ctx, "CAN'T PREDICT!", t, T.cantPredict - 0.3, { y: 540, bg: '#ff4d6d', edge: '#a3173a', until: sc.T.end + 0.1, size: 100 }); },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('tickleS', T.fingers, { gain: -8 }); S('giggle', T.fingers + 0.2, { gain: -10 }); S('buzz', T.cantPredict, { gain: -14 }); },
    review: (sc) => [T.fingers + 0.3, T.cantPredict + 0.2],
  };

  VXKIT.scenes.freak = {
    frame(sc, t) {
      animBrain(t, { alarm: true, noPacket: true, cerebOn: 0.3 });
      const cam = camAt(BR, [-8 + Math.sin(t * 20) * 0.5, 4, 120], [-8, 0, 0]);
      return { ...brainBase, cam, focus: at(BR, -14, -4, 6), aperture: 10, tint: Math.floor(t * 6) % 2 ? 0xffb0b8 : 0xffffff, shake: 0.6, invert: t > sc.T.at + 0.05 && t < sc.T.at + 0.09 ? 1 : 0 };
    },
    ui(ctx, sc, t) { slam(ctx, 'FREAK OUT!', t, T.freaks - 0.05, { y: 560, size: 150, color: '#ff4d6d', until: sc.T.end + 0.1 }); },
    sfx(sc, S) { S('alarm', sc.T.at, { gain: -8 }); S('glitch', sc.T.at + 0.1, { gain: -12 }); },
    review: (sc) => [T.freaks + 0.3],
  };

  VXKIT.scenes.laugh = {
    frame(sc, t) {
      animKid(t, 'laugh'); animFriend(t, true); animRobot(t, false);
      const cam = camLerp(kidCam([4, 12, 18], [0, 12, 0]), kidCam([8, 12, 24], [0, 11, 0]), rise(t, sc.T.at, sc.T.end));
      return { ...roomBase, cam, focus: at(RM, -4, 12, 6), aperture: 14, shake: 0.4, hud: { show: 1 } };
    },
    ui(ctx, sc, t) { slam(ctx, 'HAHAHA!', t, T.laugh, { y: 1560, size: 140, color: '#ffd23f', until: sc.T.end + 0.1 }); },
    sfx(sc, S) { S('laughS', sc.T.at + 0.05, { gain: -8 }); },
    review: (sc) => [T.laugh + 0.3],
  };

  VXKIT.scenes.robot = {
    frame(sc, t) {
      animKid(t, 'robot'); animFriend(t, false); animRobot(t, true);
      O.kid.root.position.set(18, 0, 22); O.kid.root.rotation.set(0, Math.PI, 0);
      const cam = camLerp(camAt(RM, [50, 30, 62], [18, 10, 10]), camAt(RM, [44, 26, 56], [18, 11, 12]), rise(t, sc.T.at, sc.T.end));
      return { ...roomBase, cam, focus: at(RM, 18, 11, 12), aperture: 12, hud: { show: 1 } };
    },
    ui(ctx, sc, t) {
      badge(ctx, 'THE CHEAT', t, T.cheat - 0.05, { y: 540, bg: '#4dff8a', edge: '#1f9a4a', until: T.robot, size: 110 });
      pin3d(ctx, O.robot.localToWorld(v3(0, 2, 0)), 'TICKLE ROBOT', t, T.robot, { side: 1, dx: 40, dy: -200, color: '#4dd7ff', until: sc.T.end + 0.1 });
      pin3d(ctx, O.stick.localToWorld(v3(0, 4, 0)), 'YOU CONTROL IT', t, T.oneHand - 0.1, { side: -1, dx: 60, dy: -160, color: '#ff4d6d', until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('ding', T.cheat, { gain: -10 }); S('servo', T.robot, { gain: -10 }); S('pin', T.oneHand); S('servo', T.other, { gain: -12 }); },
    review: (sc) => [T.cheat + 0.2, T.robot + 0.4, T.other + 0.3],
  };

  VXKIT.scenes.delay = {
    frame(sc, t) {
      animKid(t, 'robot'); animFriend(t, false); animRobot(t, true);
      O.kid.root.position.set(18, 0, 22); O.kid.root.rotation.set(0, Math.PI, 0);
      const cam = camLerp(camAt(RM, [26, 18, 34], [16, 12, 12]), camAt(RM, [34, 20, 44], [18, 12, 12]), rise(t, T.breaks - 0.2, sc.T.end));
      return { ...roomBase, cam, focus: at(RM, 16, 12, 12), aperture: 14, shake: t > T.breaks ? 0.3 : 0, hud: { show: 1 } };
    },
    ui(ctx, sc, t) {
      const d = rise(t, T.delay - 0.1, T.fifth + 0.3);
      chip(ctx, 'DELAY', `+${(0.2 * d).toFixed(2)} S`, W / 2 - 190, 330, { w: 380, h: 130, size: 70, color: '#7ff0ff' });
      // prediction card cracks
      const k = pop(t, T.fifth + 0.4, 0.3); if (k > 0) {
        ctx.save(); ctx.translate(W / 2, 600); ctx.scale(k, k); ctx.rotate(-0.04);
        const broken = t > T.breaks;
        ctx.fillStyle = UI.ink; ctx.beginPath(); ctx.roundRect(-300, -70, 600, 150, 30); ctx.fill(); ctx.fillStyle = broken ? '#ff4d6d' : '#c77dff'; ctx.beginPath(); ctx.roundRect(-292, -78, 584, 146, 26); ctx.fill();
        gameText(ctx, broken ? 'PREDICTION: ERROR' : 'PREDICTION: OK', 0, -4, 56, '#fff', { depth: 3 });
        if (broken) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-60, -78); ctx.lineTo(-20, -10); ctx.lineTo(-50, 30); ctx.lineTo(-10, 68); ctx.stroke(); }
        ctx.restore();
      }
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('tick', T.delay, { gain: -12 }); S('tick', T.fifth, { gain: -12 }); S('glitch', T.breaks, { gain: -8 }); S('giggle', T.breaks + 0.3, { gain: -8 }); },
    review: (sc) => [T.fifth + 0.2, T.breaks + 0.4],
  };

  VXKIT.scenes.end = {
    frame(sc, t) {
      const k = rise(t, sc.T.at, DURATION - 0.05);
      animKid(t, k < 0.5 ? 'laugh' : 'self'); animFriend(t, false); animRobot(t, false); O.kid.root.position.set(-4, 0, 6); O.kid.root.rotation.set(0, 0.2, 0);
      const cam = camLerp(kidCam([6, 12, 20], [0, 11, 0]), hookCam(0), ease.inOutSine(k));
      return { ...roomBase, cam, focus: at(RM, -4, 10, 6), aperture: 14, hud: { show: 1 - k, ha: k < 0.5 } };
    },
    ui(ctx, sc, t) { slam(ctx, 'YOU CAN!', t, T.now + 0.1, { y: 560, size: 170, color: '#4dff8a', until: DURATION + 1 }); },
    sfx(sc, S) { S('stamp', T.now + 0.1, { gain: -10 }); S('laughS', T.now + 0.2, { gain: -12 }); },
    review: (sc) => [T.now + 0.4, DURATION - 0.05],
  };
})();
