// "Why Your Phone Dies in the Cold" (shorts/phone-cold): voxel game diorama.
// Worlds: snow    a floating snowy island with a giant phone stuck in the snow (screen = live pixel-art texture,
//                 frost voxels that creep up it, an x-ray mode that shows the battery still charged inside)
//         battery a cutaway battery "level": graphite (-) and cathode (+) blocks, an electrolyte pool that turns to
//                 honey, a separator wall, and cute lithium-ion characters that swim, slow down and jam; a wire with
//                 electrons and a light bulb shows the power getting out
//         pocket  a denim back pocket the frozen phone slides into, then leaps out of with its 30% back
// The ions' positions come from the integral of a flow-speed curve, so slowing down and speeding up stay smooth.
'use strict';

(() => {
  const SNOW = v3(0, 0, 0), BAT = v3(300, 0, 0), POCK = v3(600, 0, 0);
  const C = {
    snow: 0xf3f7ff, snow2: 0xdfe8f8, ice: 0xbfe6ff, dirt: 0x7a5236, dirt2: 0x5f3f2b, stone: 0x7c8496, stone2: 0x5d6475,
    pine: 0x2e7050, pine2: 0x22573f, trunk: 0x6b4529, frame: 0xc6d0e4, glass: 0x0d1018, back: 0x6f7dff, body: 0x31364a,
    navy: 0x241f4f, navy2: 0x302a66, graph: 0x3a3e4c, graph2: 0x4d5366, cath: 0x2b74b8, cath2: 0x46a6e0, sep: 0xaab6d0,
    copper: 0xd9853b, denim: 0x2f5c9e, denim2: 0x274e88, denim3: 0x3a6cb3, thread: 0xf2a33a, gold: 0xe3b54a, ion: 0xff5fa8,
  };
  const T = {};       // narration times, resolved in build()
  const O = {};       // scene objects
  const H01 = (i, s = 0) => hash(i * 17.17 + s * 3.31);

  // ------------------------------------------------------------ timeline curves (pure functions of t)
  const fall = (t, a, b) => 1 - smooth(inv(a, b, t));
  const rise = (t, a, b) => smooth(inv(a, b, t));
  function flowSpeed(t) {
    let v = 1;
    v = lerp(v, 0.14, rise(t, T.coldTurns + 0.3, T.honey + 0.3));
    v = lerp(v, 0.0, rise(t, T.stuck - 0.2, T.stuck + 0.5));
    v = lerp(v, 1.15, rise(t, T.again - 0.25, T.again + 0.4));
    return v;
  }
  const FLOW = [];  // cumulative flow phase, 1/240 s steps
  function flowPhase(t) { const i = clamp(t * 240, 0, FLOW.length - 1.001), k = Math.floor(i); return lerp(FLOW[k], FLOW[k + 1], i - k); }
  const jamK = (t) => rise(t, T.stuck - 0.55, T.stuck + 0.45) * fall(t, T.again - 0.3, T.again + 0.45);
  const coldK = (t) => rise(t, T.coldTurns, T.thick + 0.2) * fall(t, T.melts - 0.3, T.melts + 0.8);
  const honeyK = (t) => rise(t, T.thick - 0.5, T.honey + 0.25) * fall(t, T.honeyMelts, T.melts + 0.75);
  function power(t) {
    let p = 0.75;
    p = lerp(p, 1, rise(t, T.swimPower, T.swimPower + 0.35));
    p = lerp(p, 0.35, rise(t, T.thick, T.honey + 0.4));
    p = lerp(p, 0.06, rise(t, T.stuck, T.notEnough + 0.5));
    p = lerp(p, 1, rise(t, T.again, T.again + 0.6));
    return p;
  }
  function tempAt(t) {
    if (t < T.coldTurns) return 22;
    if (t < T.warm) return Math.round(lerp(22, -10, rise(t, T.coldTurns, T.thick + 0.2)));
    return Math.round(lerp(-10, 31, rise(t, T.warm, T.pocketEnd)));
  }

  // ------------------------------------------------------------ props
  function pine(v, x0, y0, z0, h, seed) {
    v.box(x0, y0, z0, x0 + 1, y0 + 3, z0 + 1, C.trunk);
    let y = y0 + 3; const layers = Math.max(3, Math.round(h / 4));
    for (let L = 0; L < layers; L++) {
      const r0 = Math.round(lerp(5.5, 1.5, L / (layers - 1)) * (h / 18 + 0.5));
      for (let k = 0; k < 3; k++) {
        const r = Math.max(1, r0 - k);
        for (let x = -r; x <= r + 1; x++) for (let z = -r; z <= r + 1; z++) {
          const dx = x - 0.5, dz = z - 0.5; if (dx * dx + dz * dz > r * r + 0.6) continue;
          const top = k === 2 || (dx * dx + dz * dz > (r - 1) * (r - 1) && k > 0);
          const sn = top && hash(x * 3 + z * 7 + L * 13 + seed) < 0.75;
          v.set(x0 + x, y + k, z0 + z, sn ? (hash(x + z + seed) < 0.5 ? C.snow : C.snow2) : (hash(x * 5 + z + y + seed) < 0.5 ? C.pine : C.pine2));
        }
      }
      y += 3;
    }
    v.box(x0, y, z0, x0 + 1, y + 1, z0 + 1, C.snow);
  }
  function rock(v, x0, y0, z0, r, seed) {
    v.sphere(x0, y0, z0, r, (x, y, z) => (y >= y0 + r - 1 ? C.snow : hash(x * 3 + y * 5 + z * 7 + seed) < 0.5 ? C.stone : C.stone2), 0, 0.75);
  }

  function buildIsland() {
    const v = new Vox(), R = 27;
    const tops = new Map();
    for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) {
      const a = Math.atan2(z, x), rr = R * (0.84 + 0.1 * Math.sin(a * 3 + 1) + 0.06 * Math.sin(a * 7 + 2));
      const d = Math.hypot(x, z) / rr; if (d > 1) continue;
      const top = Math.round(0.9 * Math.sin(x * 0.21 + 1) * Math.cos(z * 0.18) + 0.8 * Math.sin((x + z) * 0.13) - (d > 0.9 ? 1 : 0));
      const bottom = -Math.round(5 + Math.pow(1 - d, 1.3) * 22 + hash(x * 13 + z * 7) * 3);
      tops.set(x + ',' + z, top);
      for (let y = bottom; y <= top; y++) {
        const dep = top - y, n = hash(x * 3.1 + y * 5.3 + z * 7.7);
        const c = dep < 2 ? (n < 0.55 ? C.snow : C.snow2) : dep < 7 ? (n < 0.5 ? C.dirt : C.dirt2) : (n < 0.5 ? C.stone : C.stone2);
        v.set(x, y, z, c);
      }
      if (hash(x * 7 + z) < 0.12) v.set(x, top + 1, z, C.snow);  // little drifts
    }
    const top = (x, z) => (tops.get(x + ',' + z) ?? 0) + 1;
    for (const [x, z, h, s] of [[-17, -9, 22, 1], [-12, -18, 17, 2], [15, -14, 24, 3], [19, 3, 16, 4], [-20, 6, 14, 5], [4, -21, 19, 6], [-7, 19, 12, 7]]) pine(v, x, top(x, z), z, h, s);
    rock(v, -9, top(-9, 12) + 1, 12, 3, 1); rock(v, 13, top(13, -4) + 1, -4, 2.4, 2); rock(v, -4, top(-4, -12), -12, 2, 3);
    // a lamp post with a warm glowing lantern
    v.box(-13, top(-13, 3), 3, -13, top(-13, 3) + 9, 3, 0x2b2f3d); v.box(-14, top(-13, 3) + 10, 2, -12, top(-13, 3) + 12, 4, 0xffc46b, 2.6);
    v.box(-14, top(-13, 3) + 13, 2, -12, top(-13, 3) + 13, 4, C.snow);
    return v;
  }

  // the phone: rounded slab, metal band, glass front with a pixel-art screen, x-ray battery inside, frost voxels
  function makePhone(name) {
    const v = new Vox(), HW = 8, TOP = 32, R = 3;
    const inside = (x, y) => { const cx = clamp(x, -HW + R, HW - R), cy = clamp(y, R, TOP - R); return (x - cx) ** 2 + (y - cy) ** 2 <= R * R + 0.5; };
    const edge = (x, y) => !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
    const batt = (x, y, z) => x >= -6 && x <= 6 && y >= 3 && y <= 26 && z >= -1 && z <= 0;
    for (let x = -HW; x <= HW; x++) for (let y = 0; y <= TOP; y++) if (inside(x, y)) for (let z = -2; z <= 1; z++) {
      if (batt(x, y, z)) continue;
      v.set(x, y, z, edge(x, y) ? C.frame : z === 1 ? C.glass : z === -2 ? C.back : C.body);
    }
    v.box(-6, 23, -3, -1, 30, -3, 0x1c2030);
    for (const [cx, cy] of [[-4, 28], [-4, 25]]) { v.set(cx, cy, -4, 0x3d4a6e); v.set(cx - 1, cy, -4, 0x0b0d14); }
    v.set(-2, 25, -4, 0xfff4d0, 1.4);
    v.box(9, 19, -1, 9, 23, 0, C.frame); v.box(9, 14, -1, 9, 16, 0, C.frame); v.box(-9, 21, -1, -9, 25, 0, C.frame);
    const grp = new THREE.Group(), shell = voxMesh(v, { transparent: true, rough: 0.4 });
    grp.add(shell);
    const scr = pixelTexture(60, 124);
    const smat = new THREE.MeshBasicMaterial({ map: scr.tx, color: new THREE.Color(1.6, 1.6, 1.6), transparent: true });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(14.4, 29.8), smat); screen.position.set(0, 16, 1.53); grp.add(screen);
    // battery inside (seen in x-ray): dark cells, the bottom 30% glowing green
    const b = new Vox();
    b.box(-6, 3, -1, 6, 26, 0, (x, y) => (x === -6 || x === 6 || y === 3 || y === 26 ? 0x8ff3ff : null), 1.6);
    b.box(-5, 4, -1, 5, 25, 0, (x, y) => (y <= 10 ? null : y % 4 === 3 ? 0x3a4a6a : 0x222a40));
    b.box(-5, 4, -1, 5, 10, 0, (x, y) => (y % 3 === 0 ? 0x5dff8a : 0x3cf07a), 2.2);
    b.box(-2, 27, -1, 2, 27, 0, 0x8ff3ff, 1.6);
    const battery = voxMesh(b); grp.add(battery);
    // frost: voxels on the front band, the screen edges and the top, revealed in order (bottom-up with noise)
    const cells = [];
    for (let x = -HW; x <= HW; x++) for (let y = 0; y <= TOP; y++) if (inside(x, y)) {
      const e = Math.min(x + HW, HW - x, y, TOP - y);
      if ((edge(x, y) && hash(x * 3 + y * 11) < 0.8) || (e === 1 && hash(x * 5 + y * 7) < 0.3)) cells.push([x, y, 2, y / TOP * 0.8 + hash(x * 9 + y) * 0.5]);
    }
    for (let x = -HW + 1; x <= HW - 1; x++) for (let z = -2; z <= 1; z++) if (hash(x * 7 + z * 3) < 0.85) cells.push([x, TOP + 1, z, 0.5 + hash(x + z * 5) * 0.4]);
    cells.sort((a, c) => a[3] - c[3]);
    const iv = new Vox(); iv.set(0, 0, 0, C.ice);
    const ice = voxInstanced(iv, cells.length, { jitter: 0, noAO: true });
    cells.forEach(([x, y, z], i) => ice.userData.put(i, [x, y, z], [0, 0, 0], 1.02));
    ice.userData.count(0);
    grp.add(ice);
    const P = { grp, shell, screen, scr, battery, ice, nIce: cells.length, name };
    return P;
  }
  function phoneXray(P, k) {
    for (const m of P.shell.children) { m.material.opacity = 1 - 0.8 * k; m.material.depthWrite = k < 0.5; }
    P.screen.material.opacity = 1 - 0.9 * k; P.battery.visible = k > 0.01;
  }
  function phoneFrost(P, k) { P.ice.userData.count(Math.round(P.nIce * clamp(k))); }

  // ------------------------------------------------------------ the phone's pixel-art screen
  const DIG = {
    0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111',
    6: '111100111101111', 7: '111001001001001', 8: '111101111101111', 9: '111101111001111', '%': '101001010100101', '!': '010010010000010', ':': '000010000010000',
  };
  function ptext(g, str, x, y, s, col) {
    g.fillStyle = col;
    for (const ch of String(str)) { const p = DIG[ch]; if (p) for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (p[j * 3 + i] === '1') g.fillRect(x + i * s, y + j * s, s, s); x += 4 * s; }
  }
  const ptw = (str, s) => String(str).length * 4 * s - s;
  function battIcon(g, cx, cy, k, col, outline = '#ffffff') {
    const w = 36, h = 18, x = Math.round(cx - w / 2), y = Math.round(cy - h / 2);
    g.fillStyle = outline; g.fillRect(x, y, w, 2); g.fillRect(x, y + h - 2, w, 2); g.fillRect(x, y, 2, h); g.fillRect(x + w - 2, y, 2, h); g.fillRect(x + w, y + 5, 3, h - 10);
    g.fillStyle = col; g.fillRect(x + 4, y + 4, Math.round((w - 8) * clamp(k)), h - 8);
  }
  // mode: home (pct), warn, off (k = 0-1 collapse), dead. o.frost 0-1, o.glitch 0-1
  function drawScreen(P, mode, t, o = {}) {
    const g = P.scr.g, w = 60, h = 124;
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    if (mode === 'home') {
      for (let i = 0; i < 8; i++) { const k = i / 7; g.fillStyle = `rgb(${Math.round(lerp(40, 150, k))},${Math.round(lerp(60, 70, k))},${Math.round(lerp(190, 220, k))})`; g.fillRect(0, Math.floor(i * h / 8), w, Math.ceil(h / 8)); }
      for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(Math.floor(H01(i, 1) * w), Math.floor(H01(i, 2) * h * 0.6), 1, 1); }  // stars
      ptext(g, '9:41', 4, 4, 1, '#fff');
      const pct = Math.round(o.pct ?? 30), k = pct / 100, col = pct <= 20 ? '#ff4d5e' : pct < 50 ? '#ffd23f' : '#4dff7c';
      g.fillStyle = '#fff'; g.fillRect(46, 4, 9, 5); g.fillStyle = col; g.fillRect(47, 5, Math.max(1, Math.round(7 * k)), 3);
      battIcon(g, 30, 50, k, col);
      ptext(g, pct + '%', Math.round(30 - ptw(pct + '%', 4) / 2), 68, 4, '#fff');
      if (o.flashK) { g.fillStyle = `rgba(255,255,255,${o.flashK})`; g.fillRect(0, 0, w, h); }
    } else if (mode === 'warn') {
      const on = Math.floor(t * 6) % 2 === 0;
      g.fillStyle = on ? '#b3001e' : '#4a0010'; g.fillRect(0, 0, w, h);
      battIcon(g, 30, 46, 0.04, '#ff4d5e', on ? '#ffffff' : '#ff9aa6');
      ptext(g, '!', 26, 64, 5, on ? '#ffffff' : '#ff9aa6');
      ptext(g, '0%', Math.round(30 - ptw('0%', 2) / 2), 98, 2, '#ffd0d6');
    } else if (mode === 'off') {
      const k = o.k ?? 1;
      if (k < 1) {
        const k1 = clamp(k / 0.6), k2 = clamp((k - 0.6) / 0.4);
        const hh = Math.max(1, Math.round(lerp(h, 2, k1))), ww = Math.max(1, Math.round(lerp(w, 2, k2)));
        g.fillStyle = '#ffffff'; g.fillRect(Math.round((w - ww) / 2), Math.round((h - hh) / 2), ww, hh);
      }
    }
    if (o.glitch) {
      for (let i = 0; i < 6; i++) {
        if (hash(i + Math.floor(t * 20) * 7) > o.glitch) continue;
        const y = Math.floor(hash(i * 3 + Math.floor(t * 20)) * h), hh = 2 + Math.floor(hash(i * 5 + t) * 6), dx = Math.round((hash(i * 7 + Math.floor(t * 20)) - 0.5) * 16);
        g.drawImage(P.scr.c, 0, y, w, hh, dx, y, w, hh);
        g.fillStyle = hash(i) < 0.5 ? 'rgba(80,255,255,0.35)' : 'rgba(255,60,120,0.35)'; g.fillRect(0, y, w, 1);
      }
    }
    if (o.frost) {
      for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
        const e = Math.min(x, w - x, y * 0.6, (h - y) * 0.9) / 30, n = hash(x * 7.3 + y * 1.7);
        if (e + n * 0.55 < o.frost * 1.1) { g.fillStyle = n < 0.3 ? '#ffffff' : n < 0.7 ? '#d9f1ff' : '#a9dcff'; g.fillRect(x, y, 2, 2); }
      }
    }
    // rounded glass corners
    g.fillStyle = '#000'; for (const [x, y] of [[0, 0], [w - 2, 0], [0, h - 2], [w - 2, h - 2]]) g.fillRect(x, y, 2, 2);
    P.scr.tx.needsUpdate = true;
  }

  // ------------------------------------------------------------ particles
  function makeSnow(parent, n, size = 0.55) {
    const v = new Vox(); v.set(0, 0, 0, 0xffffff, 1.15);
    const s = voxInstanced(v, n, { noAO: true }); parent.add(s); s.userData.n = n; s.userData.size = size; return s;
  }
  // area: [x0, x1, z0, z1, yTop, yBottom]; k: 0-1 amount; wind: sideways drift per unit fallen
  function snowFall(s, t, area, k, wind = 0.15, speed = 9) {
    const n = Math.round(s.userData.n * clamp(k)), [x0, x1, z0, z1, yt, yb] = area, hgt = yt - yb;
    for (let i = 0; i < n; i++) {
      const sp = speed * (0.7 + H01(i, 3) * 0.6), fallen = (((t * sp + H01(i, 4) * hgt) % hgt) + hgt) % hgt;
      const y = yt - fallen, x = lerp(x0, x1, H01(i, 1)) + fallen * wind + Math.sin(t * 1.3 + i) * 0.8, z = lerp(z0, z1, H01(i, 2));
      s.userData.put(i, [x, y, z], [t * 2 + i, t * 1.7 + i * 2, 0], s.userData.size * (0.6 + H01(i, 5) * 0.8));
    }
    s.userData.count(n);
  }

  // ------------------------------------------------------------ worlds
  function buildSnowWorld() {
    const w = world('snow', new THREE.Group());
    w.add(voxMesh(buildIsland()));
    const P = makePhone('snow'); P.grp.position.set(0, -2, 1); P.grp.rotation.y = 0.32; w.add(P.grp); O.phone = P;
    O.snow = makeSnow(w, 900, 0.5);
    const sv = new Vox(); sv.set(0, 0, 0, 0x7fd4ff, 1.6);
    O.sweat = voxInstanced(sv, 16, { noAO: true }); w.add(O.sweat);
    const lamp = new THREE.PointLight(0xffb15c, 1.4, 40, 2); lamp.position.set(-13, 14, 3); w.add(lamp);
  }

  function buildBatteryWorld() {
    const w = world('battery', new THREE.Group()); w.position.copy(BAT);
    const v = new Vox();
    // floor tray + back wall with circuit stripes + glowing - and + signs
    v.box(-30, -8, -15, 30, -6, 14, (x, y, z) => ((x + z) % 6 === 0 ? C.navy2 : C.navy));
    v.box(-30, -5, -15, 30, 50, -14, (x, y) => (y % 7 === 0 && x % 2 === 0 ? 0x3f3785 : (x + 40) % 13 === 0 && y % 2 ? 0x3f3785 : C.navy));
    for (const s of [-1, 1]) {
      const cx = s * 21, cy = 22;
      v.box(cx - 4, cy - 1, -13, cx + 4, cy, -13, s < 0 ? 0x4dd7ff : 0xff5d8f, 2.4);
      if (s > 0) v.box(cx - 1, cy - 4, -13, cx, cy + 3, -13, 0xff5d8f, 2.4);
    }
    // graphite anode (-): layered slabs with gaps the ions sit in
    v.box(-27, -5, -11, -15, 13, 11, (x, y, z) => (y % 3 === 2 && x > -26 && Math.abs(z) < 11 ? null : (hash(x * 3 + y * 7 + z * 5) < 0.5 ? C.graph : C.graph2)));
    // cathode (+): crystal lattice
    v.box(15, -5, -11, 27, 13, 11, (x, y, z) => (y % 3 === 2 && x < 26 && Math.abs(z) < 11 ? null : ((Math.floor(x / 2) + Math.floor(y / 2) + Math.floor(z / 2)) % 2 ? C.cath : C.cath2)));
    // pool rim (front lip and back lip)
    v.box(-14, -5, 11, 14, -3, 11, 0x5a5299); v.box(-14, -5, -12, 14, 9, -12, 0x4a4389);
    // separator: a lattice wall in the middle of the pool
    v.box(0, -5, -11, 0, 8, 11, (x, y, z) => ((y + z) % 2 === 0 ? C.sep : null));
    // wire + bulb socket
    v.line([-21, 14, 0], [-21, 32, 0], C.copper, 0.9); v.line([-21, 32, 0], [21, 32, 0], C.copper, 0.9); v.line([21, 32, 0], [21, 14, 0], C.copper, 0.9);
    v.box(-2, 33, -2, 2, 36, 2, 0x9aa3b8);
    w.add(voxMesh(v));
    // bulb glass (glow, intensity follows power)
    const bv = new Vox(); bv.sphere(0, 42, 0, 5.2, (x, y) => (y > 45 ? 0xfff6c0 : 0xffd56b), 1);
    bv.box(-1, 37, -1, 1, 38, 1, 0xffb347, 1);
    O.bulb = voxMesh(bv); w.add(O.bulb);
    O.bulbLight = new THREE.PointLight(0xffc970, 2, 70, 2); O.bulbLight.position.set(0, 42, 4); w.add(O.bulbLight);
    // electrolyte: translucent volume + voxel surface tiles
    O.liquid = new THREE.Mesh(new THREE.BoxGeometry(28, 13, 22), new THREE.MeshStandardMaterial({ color: 0x3fa9ff, transparent: true, opacity: 0.38, roughness: 0.08, metalness: 0, depthWrite: false }));
    O.liquid.position.set(0, 1.0, -0.5); w.add(O.liquid); VX.noDepth.push(O.liquid);
    const NX = 28, NZ = 22;
    O.tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.6, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, roughness: 0.1 }), NX * NZ);
    O.tiles.userData = { NX, NZ }; O.tiles.frustumCulled = false; O.tiles.receiveShadow = true; w.add(O.tiles);
    for (let i = 0; i < NX * NZ; i++) O.tiles.setColorAt(i, new THREE.Color(1, 1, 1));
    // ions: round 5x5x5 glowing bodies, black eyes on the +x face; angry brows as a separate instanced layer
    const iv = new Vox();
    iv.box(-2, -2, -2, 2, 2, 2, (x, y, z) => ((Math.abs(x) === 2) + (Math.abs(y) === 2) + (Math.abs(z) === 2) >= 2 ? null : (y === 2 ? 0xff8cc4 : C.ion)));
    for (const x of [-1, 1]) { iv.set(x, 0, 3, 0x14101e); iv.set(x, 1, 3, 0x14101e); iv.set(x * 2, -1, 3, 0xffc2dc); }
    for (const [x, z] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) iv.set(x, 3, z, 0xfff3c0, 1.3);
    const NI = 28;
    O.ions = voxInstanced(iv, NI, { size: 0.6, noAO: true }); w.add(O.ions);
    const bv2 = new Vox(); bv2.set(-2, 3, 3, 0x14101e); bv2.set(-1, 2, 3, 0x14101e); bv2.set(2, 3, 3, 0x14101e); bv2.set(1, 2, 3, 0x14101e);
    O.brows = voxInstanced(bv2, NI, { size: 0.6, noAO: true }); w.add(O.brows);
    O.ionPos = [];
    // electrons on the wire
    const ev = new Vox(); ev.set(0, 0, 0, 0x7ff6ff, 2.2);
    O.elec = voxInstanced(ev, 22, { size: 1.1, noAO: true }); w.add(O.elec);
    // frost on the electrodes' tops and the pool lip (revealed with the cold)
    const fc = [];
    for (let x = -27; x <= 27; x++) for (let z = -11; z <= 11; z++) {
      if (Math.abs(x) >= 15 && Math.abs(x) <= 27 && hash(x * 3 + z * 5) < 0.8) fc.push([x, 14, z, hash(x * 7 + z)]);
      else if (Math.abs(x) < 15 && (z === 11 || z === -12) && hash(x + z) < 0.9) fc.push([x, z === 11 ? -2 : 10, z, hash(x * 5 + z)]);
    }
    fc.sort((a, b) => a[3] - b[3]);
    const fv = new Vox(); fv.set(0, 0, 0, C.ice);
    O.frost = voxInstanced(fv, fc.length, { noAO: true });
    fc.forEach(([x, y, z], i) => O.frost.userData.put(i, [x, y, z], [0, 0, 0], [1, 0.6 + hash(i) * 0.8, 1]));
    O.frost.userData.count(0); w.add(O.frost); O.nFrost = fc.length;
    O.bsnow = makeSnow(w, 360, 0.45);
  }

  function buildPocketWorld() {
    const w = world('pocket', new THREE.Group()); w.position.copy(POCK);
    const v = new Vox();
    const twill = (x, y) => { const k = (x + y + 400) % 4, n = hash(x * 3 + y * 5); return k === 0 ? C.denim2 : n < 0.12 ? C.denim3 : C.denim; };
    v.box(-34, -50, -8, 34, 14, -1, (x, y, z) => (z === -1 || Math.abs(x) === 34 || y === 14 ? twill(x, y) : C.denim2));
    v.box(-34, 15, -8, 34, 21, 0, (x, y, z) => (z === 0 && (y === 16 || y === 20) && x % 2 === 0 ? C.thread : twill(x, y + 1)));  // waistband
    for (const bx of [-24, 22]) v.box(bx, 12, 1, bx + 2, 22, 1, (x, y) => (x === bx + 1 && y % 2 ? C.thread : twill(x, y)));  // belt loops
    // back pocket: pentagon patch with contrast stitching and rivets, standing proud of the jeans (phone goes between)
    const pTop = 8, half = 16, yb = (x) => -30 + Math.abs(x) * 0.42;
    v.box(-half, -31, 4, half, pTop, 4, (x, y) => {
      if (y < yb(x)) return null;
      const inset = Math.min(half - Math.abs(x), y - yb(x), pTop - y);
      if (inset >= 1.5 && inset < 2.5 && (x + y) % 2 === 0) return C.thread;
      if (y === pTop) return C.denim2;
      return twill(x, y);
    });
    // decorative double arc stitch
    for (let x = -11; x <= 11; x++) for (const off of [0, 2]) { const y = Math.round(-6 - Math.cos((x / 11) * Math.PI / 2) * 9 + Math.abs(x) * 0.2) + off; if ((x + off) % 2 === 0) v.set(x, y, 5, C.thread); }
    for (const rx of [-half, half - 1]) v.box(rx, pTop - 1, 5, rx + 1, pTop, 5, C.gold);
    // sides of the pocket (so it reads as a pouch)
    v.box(-half, -10, 0, -half, pTop, 3, twill); v.box(half, -10, 0, half, pTop, 3, twill);
    w.add(voxMesh(v));
    const P = makePhone('pocket'); P.grp.scale.setScalar(0.78); w.add(P.grp); O.phone2 = P;
    O.warm = new THREE.PointLight(0xff8a3d, 0, 60, 2); O.warm.position.set(0, 4, 12); w.add(O.warm);
    const hv = new Vox(); hv.set(0, 0, 0, 0xff9a3c, 2.0);
    O.heat = voxInstanced(hv, 40, { noAO: true }); w.add(O.heat);
    const cv = new Vox(); cv.set(0, 0, 0, 0xffffff, 1.8);
    O.confetti = voxInstanced(cv, 90, { noAO: true }); w.add(O.confetti);
    const pal = [0xffd23f, 0xff4d6d, 0x4dd7ff, 0x7dff8a, 0xc77dff, 0xffffff];
    for (const p of O.confetti.userData.parts) { for (let i = 0; i < 90; i++) p.setColorAt(i, new THREE.Color(pal[i % pal.length])); p.instanceColor.needsUpdate = true; }
    O.drip = voxInstanced((() => { const d = new Vox(); d.set(0, 0, 0, 0x8fd8ff, 1.3); return d; })(), 14, { noAO: true }); w.add(O.drip);
  }

  // ------------------------------------------------------------ per-frame animation of each world
  function animIons(t, o = {}) {
    const ph = flowPhase(t), jk = jamK(t), NI = 28, honey = honeyK(t), pos = [];
    for (let i = 0; i < NI; i++) {
      const rate = 0.55 + H01(i, 1) * 0.3, s = (ph * rate * 0.11 + H01(i, 2)) % 1;
      const lane = H01(i, 3), x = lerp(-22, 22, s), wig = Math.sin(t * (7 - 5 * honey) + i * 1.7);
      let p = [x, lerp(-3, 5, H01(i, 4)) + wig * 0.35 * (1 - jk), lerp(-8.5, 8.5, lane)];
      // queue slot behind the separator
      const q = [-3.2 - (i % 5) * 2.6, -1.8 + Math.floor(i / 30) * 3 + H01(i, 6) * 0.6, -8 + (Math.floor(i / 5) % 6) * 3.2 + (H01(i, 7) - 0.5) * 0.4];
      const k = x < 1 ? jk : 0;  // ions already past the wall just stop where they are
      p = [lerp(p[0], q[0], k) + Math.sin(t * 13 + i) * 0.12 * jk, lerp(p[1], q[1], k), lerp(p[2], q[2], k)];
      const rot = [Math.sin(t * 3 + i) * 0.15 * (1 - jk), Math.sin(t * 5 + i * 2) * 0.25 * (1 - jk) + (jk > 0.5 ? Math.sin(t * 17 + i) * 0.12 : 0), wig * 0.12];
      const inPool = Math.abs(p[0]) < 14.5, sc = inPool ? 1 : clamp(1 - (Math.abs(p[0]) - 14.5) / 2.5);
      O.ions.userData.put(i, p, rot, sc); O.brows.userData.put(i, p, rot, sc * smooth(clamp(jk * 2 - 0.4)));
      pos.push(v3(p[0], p[1], p[2]).add(BAT));
    }
    O.ions.userData.count(NI); O.brows.userData.count(jk > 0.05 ? NI : 0);
    O.ionPos = pos;
  }
  function animPool(t) {
    const hk = honeyK(t), { NX, NZ } = O.tiles.userData, m = new THREE.Matrix4(), c = new THREE.Color(), water = col3(0x5ec2ff), honey = col3(0xb8680a), water2 = col3(0x3d8fe0), honey2 = col3(0x7a3e04);
    const amp = lerp(0.9, 0.18, hk), sp = lerp(2.4, 0.35, hk);
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
      const x = i - NX / 2 + 0.5, z = j - NZ / 2, wv = Math.sin(x * 0.55 + t * sp) * 0.6 + Math.sin(z * 0.7 - t * sp * 0.8 + x * 0.2) * 0.4;
      const y = 7.6 + Math.round(wv * amp * 2) / 2;
      m.makeTranslation(x, y, z - 0.5); O.tiles.setMatrixAt(i * NZ + j, m);
      const n = (wv + 1) / 2; c.copy(water2).lerp(water, n).lerp(c.clone().copy(honey2).lerp(honey, n), hk);
      O.tiles.setColorAt(i * NZ + j, c);
    }
    O.tiles.instanceMatrix.needsUpdate = true; O.tiles.instanceColor.needsUpdate = true;
    O.liquid.material.color.copy(col3(0x3fa9ff)).lerp(col3(0xd07a0a), hk); O.liquid.material.opacity = lerp(0.36, 0.42, hk);
    O.tiles.material.opacity = lerp(0.72, 0.62, hk);
  }
  function animCircuit(t) {
    const p = power(t), flick = t > T.notEnough - 0.3 && t < T.warm ? (hash(Math.floor(t * 14)) < 0.35 ? 0.4 : 1) : 1;
    const bright = (0.12 + 2.3 * p) * flick;
    O.bulb.userData.glow.material.color.setScalar(bright);
    O.bulbLight.intensity = 3.5 * p * flick;
    const path = [[-21, 14], [-21, 32], [21, 32], [21, 14]], segs = [18, 42, 18], L = 78, n = 22, ph = flowPhase(t) * 0.35 + t * 0.4 * p;
    for (let i = 0; i < n; i++) {
      let d = ((i / n + ph * 0.25) % 1) * L, k = 0; while (k < 2 && d > segs[k]) { d -= segs[k]; k++; }
      const a = path[k], b = path[k + 1], u = d / segs[k];
      O.elec.userData.put(i, [lerp(a[0], b[0], u), lerp(a[1], b[1], u), 1.2], [0, 0, 0], 0.5 + 0.6 * p);
    }
    O.elec.userData.count(p > 0.1 ? n : Math.round(n * p * 10));
  }
  function animBattery(t) {
    animIons(t); animPool(t); animCircuit(t);
    const ck = coldK(t);
    O.frost.userData.count(Math.round(O.nFrost * ck));
    snowFall(O.bsnow, t, [-32, 32, -12, 14, 50, -6], ck, 0.25, 8);
  }

  // ------------------------------------------------------------ build
  VXKIT.build = () => {
    const q = (s) => cue(s);
    Object.assign(T, {
      cold: q('cold hits'), dead: q('dead'), never: q('never left'), inside: q('Inside'), lithium: q('lithium'), side: q('from one side'),
      other: q('other'), swimPower: q('That swim'), coldTurns: q('But cold'), thick: q('thick'), honey: q('honey'), now: q("Now they're"),
      stuck: q('stuck'), notEnough: q('Not enough'), panics: q('panics'), shuts: q('shuts'), warm: q('Warm it'), pocketW: q('pocket'),
      honeyMelts: q('The honey'), melts: q('melts'), again: q('swim again'), andYour: q('And your'), back: q('comes back'),
      neverGone: q('never gone'), just: q('Just frozen'), frozen: q('frozen'), traffic2: q('traffic#2'),
    });
    T.pocketEnd = T.honeyMelts;
    FLOW.length = 0; let acc = 0;
    for (let i = 0; i <= Math.ceil(DURATION * 240) + 2; i++) { FLOW.push(acc); acc += flowSpeed(i / 240) / 240; }
    buildSnowWorld(); buildBatteryWorld(); buildPocketWorld();
  };

  // ------------------------------------------------------------ HUD: CHARGE bar (stays 30%), POWER bar, temperature chip
  function hudBar(ctx, x, y, label, k, col, t, warn) {
    ctx.save();
    ctx.fillStyle = 'rgba(20,16,50,0.72)'; ctx.beginPath(); ctx.roundRect(x, y, 470, 74, 22); ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = UI.ink; ctx.stroke();
    ctx.font = "400 30px 'Archivo Black'"; ctx.fillStyle = '#ffffff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillText(label, x + 20, y + 38);
    const bx = x + 178, n = 10;
    for (let i = 0; i < n; i++) {
      const on = i < Math.round(k * n) || (i === 0 && k > 0.01);
      ctx.fillStyle = on ? (warn && Math.floor(t * 6) % 2 ? '#ffffff' : col) : 'rgba(255,255,255,0.14)';
      ctx.beginPath(); ctx.roundRect(bx + i * 27, y + 17, 22, 40, 6); ctx.fill();
      if (on) { ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(bx + i * 27 + 3, y + 20, 16, 8); }
    }
    ctx.restore();
  }
  VXKIT.hud = (ctx, st, t) => {
    const h = st.hud; if (!h || h.show <= 0.001) return;
    ctx.save(); ctx.globalAlpha = h.show; ctx.translate(0, (1 - h.show) * -60);
    hudBar(ctx, 40, 170, 'CHARGE', 0.3, '#ffd23f', t, false);
    ctx.font = "400 34px 'Archivo Black'"; ctx.fillStyle = '#ffd23f'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const p = h.power ?? 1, pc = p > 0.6 ? '#5dff8a' : p > 0.25 ? '#ffb13b' : '#ff4d5e';
    hudBar(ctx, 40, 256, 'POWER', p, pc, t, p < 0.15);
    // temp chip
    const tp = h.temp ?? 22, cold = tp < 5, x = W - 300, y = 170;
    ctx.fillStyle = cold ? '#2a6fd6' : tp > 26 ? '#ff7a2f' : '#3a9a6a'; ctx.beginPath(); ctx.roundRect(x, y, 260, 104, 28); ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = UI.ink; ctx.stroke();
    gameText(ctx, `${tp}°C`, x + 158, y + 52, 50, '#ffffff', { depth: 4 });
    // thermometer glyph
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(x + 26, y + 18, 20, 56, 10); ctx.fill(); ctx.beginPath(); ctx.arc(x + 36, y + 76, 17, 0, TAU); ctx.fill();
    ctx.fillStyle = cold ? '#4dd7ff' : '#ff4d5e'; ctx.beginPath(); ctx.arc(x + 36, y + 76, 11, 0, TAU); ctx.fill();
    const fill = clamp((tp + 15) / 50); ctx.fillRect(x + 31, y + 70 - 46 * fill, 10, 46 * fill + 4);
    ctx.restore();
  };
  const hudOn = (t) => rise(t, T.inside + 0.15, T.inside + 0.5) * fall(t, T.frozen + 0.6, T.frozen + 1.1);
  const hud = (t, extra = {}) => ({ show: hudOn(t), power: power(t), temp: tempAt(t), ...extra });

  // ------------------------------------------------------------ cameras + scenes
  const PH_ANG = 0.32, A0 = PH_ANG + 0.55, PHC = v3(0, 13, 1), ISL = v3(0, 6, 0);
  const hookCam = (t) => orbit(ISL, 118, 34, A0 + 0.045 * t, 38);
  const SKY = { day: ['#6fa6ff', '#eaf4ff'], storm: ['#4f6596', '#c5d4ee'], lab: ['#140f36', '#3a2b80'], ice: ['#0f2346', '#4c86c4'], warm: ['#ff8f4a', '#ffe0b0'], party: ['#5a6dff', '#ffc9ec'] };
  const lerpSky = (a, b, k) => [0, 1].map((i) => '#' + new THREE.Color(a[i]).lerp(new THREE.Color(b[i]), k).getHexString());
  const snowBase = (t, k) => ({ world: 'snow', bg: lerpSky(SKY.day, SKY.storm, k), hemi: [0xcfe2ff, 0x56607a, lerp(0.95, 0.7, k)], sun: { dir: v3(0.6, 1, 0.5), color: 0xfff0dc, i: lerp(1.9, 1.0, k) }, shadowAt: v3(0, 0, 0), shadowR: 42, exposure: 0.78, bloom: 0.5 });

  VXKIT.scenes.hook = {
    frame(sc, t) {
      const ck = rise(t, T.cold - 0.1, T.cold + 0.9), x = rise(t, T.never + 0.05, T.never + 0.5);
      let cam = hookCam(t);
      const close = { pos: v3(PHC.x + Math.sin(PH_ANG + 0.15) * 62, 18, PHC.z + Math.cos(PH_ANG + 0.15) * 62), look: v3(0, 14, 1), fov: 38 }; close.pos.lerp(v3(0, 14, 1), -0.3);
      cam = camLerp(cam, { ...orbit(v3(0, 11, 1), 82, 20, A0 + 0.045 * t - 0.3, 38) }, rise(t, T.cold, T.dead + 0.3));
      cam = camLerp(cam, close, rise(t, T.never - 0.1, sc.T.end));
      const P = O.phone, dead = t >= T.dead;
      phoneFrost(P, rise(t, T.cold, T.dead + 0.1) * (1 - x));
      phoneXray(P, x);
      if (!dead) drawScreen(P, 'home', t, { pct: 30, frost: rise(t, T.cold + 0.1, T.dead) * 0.4, glitch: rise(t, T.cold + 0.6, T.dead) });
      else drawScreen(P, 'off', t, { k: inv(T.dead, T.dead + 0.25, t), frost: 0.4 });
      snowFall(O.snow, t, [-48, 44, -44, 48, 60, -14], lerp(0.35, 1, ck), lerp(0.1, 0.9, ck), lerp(8, 22, ck));
      O.sweat.userData.count(0);
      return { ...snowBase(t, ck), cam, focus: PHC, aperture: lerp(12, 18, x), bg: lerpSky(snowBase(t, ck).bg, ['#0c1838', '#2b4f8a'], x * 0.85), tint: new THREE.Color(1, 1, 1).lerp(new THREE.Color(0.85, 1.0, 1.15), x), shake: ck * (1 - x) * 0.5 + (t > T.dead && t < T.dead + 0.25 ? 1.2 : 0), flash: t > T.dead && t < T.dead + 0.08 ? 0.6 : 0, hud: { show: 0 } };
    },
    ui(ctx, sc, t) {
      badge(ctx, '-10°C', t, T.cold + 0.05, { y: 560, bg: '#4db8ff', edge: '#1f6fb5', until: T.dead - 0.05, rot: 0.04 });
      badge(ctx, 'DEAD?!', t, T.dead, { y: 560, bg: '#ff4d6d', edge: '#a3173a', until: T.never + 0.1, size: 130 });
      badge(ctx, 'STILL CHARGED!', t, T.never + 0.35, { y: 470, bg: '#4dff8a', edge: '#1f9a4a', color: '#ffffff', until: sc.T.end + 0.2, size: 90 });
      pin3d(ctx, O.phone.grp.localToWorld(v3(0, 8, 0)), '30% INSIDE', t, T.never + 0.55, { side: 1, color: '#5dff8a', dx: 110, dy: 120 });
    },
    sfx(sc, S) { S('whoosh', 0.05, { gain: -20 }); S('glitch', T.cold + 0.5); S('stamp', T.dead); S('riser', T.never - 0.2); S('pin', T.never + 0.35); },
    review: (sc) => [1.0, T.cold + 0.7, T.dead + 0.4, sc.T.end - 0.3],
  };

  VXKIT.scenes.battery = {
    frame(sc, t, lt) {
      animBattery(t);
      const c0 = { pos: BAT.clone().add(v3(-46, 78, 128)), look: BAT.clone().add(v3(0, 12, 0)), fov: 38 };
      const c1 = { pos: BAT.clone().add(v3(40, 30, 92)), look: BAT.clone().add(v3(0, 6, 0)), fov: 38 };
      let cam = camLerp(c0, c1, rise(t, sc.T.at, T.lithium - 0.2));
      // ride along with the swimmers, left to right
      const tk = rise(t, T.side - 0.35, T.other + 0.3);
      const track = { pos: BAT.clone().add(v3(lerp(-18, 10, tk), 8, 40)), look: BAT.clone().add(v3(lerp(-8, 18, tk), 1, 0)), fov: 38 };
      cam = camLerp(cam, track, rise(t, T.side - 0.45, T.side + 0.1));
      const up = { pos: BAT.clone().add(v3(6, 30, 118)), look: BAT.clone().add(v3(0, 24, 0)), fov: 38 };
      cam = camLerp(cam, up, rise(t, T.swimPower - 0.2, T.swimPower + 0.5));
      return { world: 'battery', cam, focus: cam.look, aperture: 12, bg: SKY.lab, hemi: [0x9aa8ff, 0x2a1f55, 0.75], sun: { dir: v3(0.3, 1, 0.7), color: 0xe6e6ff, i: 1.35 }, shadowAt: BAT, shadowR: 50, exposure: 0.95, bloom: 0.65, hud: hud(t), flash: t > T.swimPower + 0.1 && t < T.swimPower + 0.18 ? 0.25 : 0 };
    },
    ui(ctx, sc, t) {
      const ion = O.ionPos.reduce((b, p) => (Math.abs(p.x - BAT.x + 6) < Math.abs(b.x - BAT.x + 6) ? p : b), O.ionPos[0]);
      pin3d(ctx, ion, 'LITHIUM IONS', t, T.lithium - 0.1, { until: T.side - 0.2, side: 1, dx: 90, dy: -190, color: '#ffd23f' });
      pin3d(ctx, BAT.clone().add(v3(-21, 13, 8)), '- SIDE', t, T.side - 0.1, { until: T.other + 0.4, side: -1, dx: 60, dy: -160 });
      pin3d(ctx, BAT.clone().add(v3(21, 13, 8)), '+ SIDE', t, T.other - 0.1, { until: T.swimPower, side: 1, dx: 40, dy: -160 });
      badge(ctx, 'SWIM = POWER', t, T.swimPower + 0.2, { y: 600, bg: '#ffd23f', edge: '#c8901a', color: '#ffffff', until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('whooshDown', sc.T.at - 0.2); S('pin', T.lithium); S('whoosh', T.side - 0.3, { gain: -16 }); S('riser', T.swimPower - 0.4, { gain: -14 }); S('pin', T.swimPower + 0.2); },
    review: (sc) => [sc.T.at + 0.6, T.lithium + 0.4, T.side + 0.6, T.swimPower + 0.7],
  };

  VXKIT.scenes.cold = {
    frame(sc, t) {
      animBattery(t);
      const k = rise(t, sc.T.at, sc.T.end);
      const a = { pos: BAT.clone().add(v3(-52, 60, 104)), look: BAT.clone().add(v3(0, 8, 0)), fov: 38 };
      const b = { pos: BAT.clone().add(v3(-14, 28, 62)), look: BAT.clone().add(v3(-2, 4, 0)), fov: 38 };
      const ck = coldK(t);
      return { world: 'battery', cam: camLerp(a, b, ease.inOutSine(k)), focus: BAT.clone().add(v3(-2, 5, 4)), aperture: 18, bg: lerpSky(SKY.lab, SKY.ice, ck), hemi: [0xbfe0ff, 0x24305a, lerp(0.75, 0.95, ck)], sun: { dir: v3(0.3, 1, 0.7), color: 0xe8f2ff, i: 1.4 }, shadowAt: BAT, shadowR: 50, exposure: 0.95, bloom: 0.6, tint: new THREE.Color(1, 1, 1).lerp(new THREE.Color(0.9, 0.97, 1.08), ck), hud: hud(t) };
    },
    ui(ctx, sc, t) { badge(ctx, 'THICK AS HONEY', t, T.honey - 0.05, { y: 600, bg: '#ffb020', edge: '#b86e00', until: sc.T.end + 0.1, size: 96 }); },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('glitch', T.coldTurns + 0.2, { gain: -16 }); S('whooshDown', T.thick); S('pin', T.honey); },
    review: (sc) => [sc.T.at + 0.5, T.thick + 0.3, T.honey + 0.5],
  };

  VXKIT.scenes.jam = {
    frame(sc, t) {
      animBattery(t);
      const k = rise(t, sc.T.at, T.notEnough);
      const a = { pos: BAT.clone().add(v3(-30, 22, 30)), look: BAT.clone().add(v3(-6, 1, 0)), fov: 40 };
      const b = { pos: BAT.clone().add(v3(-20, 20, 36)), look: BAT.clone().add(v3(-6, 1, 0)), fov: 40 };
      let cam = camLerp(a, b, k);
      const up = { pos: BAT.clone().add(v3(10, 28, 100)), look: BAT.clone().add(v3(0, 25, 0)), fov: 38 };
      cam = camLerp(cam, up, rise(t, T.notEnough - 0.15, T.notEnough + 0.6));
      const sh = t < T.notEnough ? 0.15 : 0;
      return { world: 'battery', cam, focus: t < T.notEnough ? BAT.clone().add(v3(-6, 0, 2)) : cam.look, aperture: 22, bg: SKY.ice, hemi: [0xbfe0ff, 0x24305a, 0.95], sun: { dir: v3(0.3, 1, 0.7), color: 0xe8f2ff, i: 1.4 }, shadowAt: BAT, shadowR: 50, exposure: 0.95, bloom: 0.6, tint: new THREE.Color(0.9, 0.97, 1.08), shake: sh, hud: hud(t) };
    },
    ui(ctx, sc, t) {
      if (t < T.notEnough) O.ionPos.slice(0, 18).forEach((p, i) => {
        if (i % 3) return;
        const [x, y, z] = project(p.clone().add(v3(0, 2.6, 0))); if (z > 1 || x < 60 || x > W - 60) return;
        const k = pop(t, T.stuck + 0.1 + (i / 3) * 0.12, 0.25); if (k <= 0) return;
        ctx.save(); ctx.translate(x, y - 40); ctx.scale(k, k);
        ctx.fillStyle = UI.ink; ctx.beginPath(); ctx.roundRect(-33, -44, 66, 76, 18); ctx.fill();
        ctx.fillStyle = '#ff4d5e'; ctx.beginPath(); ctx.roundRect(-27, -38, 54, 64, 14); ctx.fill();
        gameText(ctx, '!', 0, -4, 52, '#fff', { depth: 3, shine: false });
        ctx.restore();
      });
      badge(ctx, 'TRAFFIC JAM', t, T.stuck - 0.05, { y: 560, bg: '#ff4d6d', edge: '#a3173a', until: T.notEnough - 0.05 });
      badge(ctx, 'LOW POWER', t, T.notEnough + 0.5, { y: 560, bg: '#ff7a2f', edge: '#a8420d', until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('buzz', T.stuck + 0.1, { gain: -12 }); S('whooshDown', T.notEnough + 0.1); S('glitch', T.notEnough + 0.5, { gain: -14 }); },
    review: (sc) => [T.stuck + 0.5, T.notEnough + 0.8],
  };

  VXKIT.scenes.panic = {
    frame(sc, t) {
      const P = O.phone, off = t >= T.shuts;
      phoneFrost(P, 1); phoneXray(P, 0);
      if (!off) drawScreen(P, 'warn', t, { frost: 0.3, glitch: rise(t, T.panics, T.shuts) * 0.8 });
      else drawScreen(P, 'off', t, { k: inv(T.shuts + 0.1, T.shuts + 0.45, t), frost: 0.3 });
      const k = rise(t, sc.T.at, sc.T.end);
      const ang = PH_ANG + lerp(-0.25, 0.1, k);
      const cam = { pos: v3(Math.sin(ang) * lerp(66, 52, k), lerp(20, 16, k), 1 + Math.cos(ang) * lerp(66, 52, k)), look: v3(0, 14.5, 1), fov: 38 };
      snowFall(O.snow, t, [-48, 44, -44, 48, 60, -14], 0.9, 0.7, 18);
      // sweat drops flying off while it panics
      const pk = rise(t, T.panics - 0.2, T.panics + 0.2) * (off ? fall(t, T.shuts, T.shuts + 0.3) : 1);
      for (let i = 0; i < 16; i++) {
        const per = 0.55, lt = ((t + H01(i, 1) * per) % per) / per, side = i % 2 ? 1 : -1;
        const p = P.grp.localToWorld(v3(side * (9 + lt * 7), 30 + lt * 5 - lt * lt * 14, 2 + H01(i, 3) * 2));
        O.sweat.userData.put(i, [p.x, p.y, p.z], [0, 0, 0], 0.9 * (1 - lt * 0.5));
      }
      O.sweat.userData.count(pk > 0.1 ? 16 : 0);
      const blinkRed = !off && Math.floor(t * 6) % 2 === 0;
      return { ...snowBase(t, 1), cam, focus: v3(0, 15, 1), aperture: 18, shake: off ? 0 : 0.25 + rise(t, T.panics, T.panics + 0.3) * 0.7, tint: blinkRed ? 0xffc8c8 : 0xffffff, flash: t > T.shuts && t < T.shuts + 0.06 ? 0.5 : 0, hud: hud(t) };
    },
    ui(ctx, sc, t) {
      badge(ctx, 'PANIC!', t, T.panics, { y: 560, bg: '#ff4d6d', edge: '#a3173a', until: T.shuts, size: 130, rot: 0.06 });
      badge(ctx, 'SHUT DOWN', t, T.shuts + 0.35, { y: 560, bg: '#3a3f55', edge: '#16182a', until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('vibrate', sc.T.at + 0.1); S('buzz', T.panics); S('stamp', T.shuts + 0.1); },
    review: (sc) => [sc.T.at + 0.5, T.panics + 0.3, T.shuts + 0.6],
  };

  function pocketPhone(t, y, spin = 0, iceK = 1) {
    const P = O.phone2; P.grp.position.set(0, y, 1.6); P.grp.rotation.set(0, spin, 0);
    phoneFrost(P, iceK); phoneXray(P, 0);
  }
  function animHeat(t, k) {
    for (let i = 0; i < 40; i++) {
      const per = 2.2, lt = ((t * (0.8 + H01(i, 1) * 0.5) + H01(i, 2) * per) % per) / per;
      O.heat.userData.put(i, [lerp(-18, 18, H01(i, 3)) + Math.sin(t * 2 + i) * 1.2, -24 + lt * 46, lerp(5, 12, H01(i, 4))], [0, t + i, 0], 0.7 * Math.sin(lt * Math.PI));
    }
    O.heat.userData.count(Math.round(40 * k));
  }
  const pocketBase = (t, k) => ({ world: 'pocket', bg: lerpSky(SKY.ice, SKY.warm, k), hemi: [0xffe2c4, 0x3a2a40, 0.85], sun: { dir: v3(-0.4, 1, 0.8), color: 0xffe6c8, i: 1.6 }, shadowAt: POCK, shadowR: 55, exposure: 0.9, bloom: 0.6 });

  VXKIT.scenes.pocket = {
    frame(sc, t) {
      const k = rise(t, sc.T.at + 0.05, T.pocketW + 0.35), wk = rise(t, sc.T.at + 0.2, sc.T.end);
      pocketPhone(t, lerp(30, -12, ease.inOutSine(k)) + (k >= 1 ? 0 : Math.sin(k * Math.PI) * 2), 0, 1 - 0.6 * wk);
      drawScreen(O.phone2, 'off', t, { k: 1, frost: 0.5 * (1 - wk) });
      O.warm.intensity = 3 * wk; animHeat(t, wk); O.confetti.userData.count(0);
      for (let i = 0; i < 14; i++) { const lt = ((t * 1.3 + H01(i, 1)) % 1); O.drip.userData.put(i, [lerp(-8, 8, H01(i, 2)), 6 - lt * 26, 7], [0, 0, 0], 0.6 * (1 - lt)); }
      O.drip.userData.count(wk > 0.3 ? 14 : 0);
      const cam = camLerp({ pos: POCK.clone().add(v3(26, 16, 124)), look: POCK.clone().add(v3(0, 0, 0)), fov: 38 }, { pos: POCK.clone().add(v3(14, 8, 104)), look: POCK.clone().add(v3(0, -3, 0)), fov: 38 }, rise(t, sc.T.at, sc.T.end));
      return { ...pocketBase(t, wk), cam, focus: POCK.clone().add(v3(0, 0, 5)), aperture: 12, hud: hud(t), shake: t > T.pocketW + 0.25 && t < T.pocketW + 0.45 ? 0.6 : 0 };
    },
    ui(ctx, sc, t) { badge(ctx, '+ BODY HEAT', t, T.pocketW + 0.1, { y: 560, bg: '#ff8a3d', edge: '#a8420d', until: sc.T.end + 0.1 }); },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('zip', T.pocketW + 0.2); },
    review: (sc) => [T.pocketW + 0.5],
  };

  VXKIT.scenes.melt = {
    frame(sc, t) {
      animBattery(t);
      const a = { pos: BAT.clone().add(v3(34, 40, 96)), look: BAT.clone().add(v3(0, 6, 0)), fov: 38 };
      const b = { pos: BAT.clone().add(v3(-6, 14, 50)), look: BAT.clone().add(v3(2, 3, 0)), fov: 38 };
      let cam = camLerp(a, b, rise(t, sc.T.at, T.again));
      const up = { pos: BAT.clone().add(v3(0, 30, 114)), look: BAT.clone().add(v3(0, 23, 0)), fov: 38 };
      cam = camLerp(cam, up, rise(t, T.again + 0.4, sc.T.end));
      const wk = 1 - coldK(t);
      return { world: 'battery', cam, focus: cam.look, aperture: 12, bg: lerpSky(SKY.ice, SKY.lab, wk), hemi: [0xffd6b0, 0x2a1f55, 0.85], sun: { dir: v3(-0.3, 1, 0.7), color: 0xffe2c0, i: 1.5 }, shadowAt: BAT, shadowR: 50, exposure: 0.98, bloom: 0.7, hud: hud(t), flash: t > T.again + 0.5 && t < T.again + 0.58 ? 0.25 : 0 };
    },
    ui(ctx, sc, t) { badge(ctx, 'SWIM AGAIN!', t, T.again, { y: 600, bg: '#4dff8a', edge: '#1f9a4a', until: sc.T.end + 0.1 }); },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('riser', T.melts - 0.1, { gain: -14 }); S('pin', T.again); },
    review: (sc) => [T.melts + 0.4, T.again + 0.5],
  };

  VXKIT.scenes.back = {
    frame(sc, t) {
      const jump = rise(t, sc.T.at + 0.05, sc.T.at + 0.85), hop = Math.sin(clamp(inv(sc.T.at + 0.05, sc.T.at + 0.85, t)) * Math.PI) * 10;
      const y = lerp(-12, 24, ease.out(jump)) + hop + Math.sin(t * 2.2) * 0.6 * jump;
      pocketPhone(t, y, ease.inOut(jump) * TAU + Math.sin(t * 1.4) * 0.25 * jump, 0);
      const pct = Math.round(30 * rise(t, sc.T.at + 0.5, T.back + 0.05));
      if (t < sc.T.at + 0.45) drawScreen(O.phone2, 'off', t, { k: 1 });
      else drawScreen(O.phone2, 'home', t, { pct, flashK: clamp(1 - (t - sc.T.at - 0.45) / 0.25) });
      O.warm.intensity = 3; animHeat(t, 0.6); O.drip.userData.count(0);
      // confetti burst on "comes back"
      const lt = t - T.back;
      if (lt > 0) {
        for (let i = 0; i < 90; i++) {
          const a = H01(i, 1) * TAU, el = H01(i, 2) * 1.2 + 0.2, sp = 22 + H01(i, 3) * 26;
          const x = Math.cos(a) * Math.cos(el) * sp * lt, z = Math.sin(a) * Math.cos(el) * sp * lt * 0.5 + 6, yy = 26 + Math.sin(el) * sp * lt - 18 * lt * lt;
          O.confetti.userData.put(i, [x, yy, z], [t * 4 + i, t * 3, i], 0.9);
        }
        O.confetti.userData.count(lt < 2.5 ? 90 : 0);
      } else O.confetti.userData.count(0);
      const cam = { pos: POCK.clone().add(v3(Math.sin(t * 0.3) * 12, lerp(10, 30, ease.out(jump)), lerp(118, 96, jump))), look: POCK.clone().add(v3(0, lerp(-2, 30, ease.out(jump)), 0)), fov: 38 };
      return { ...pocketBase(t, 1), bg: SKY.party, cam, focus: POCK.clone().add(v3(0, y + 10, 2)), aperture: 12, bloom: 0.75, hud: hud(t), flash: lt > 0 && lt < 0.08 ? 0.35 : 0 };
    },
    ui(ctx, sc, t) {
      badge(ctx, '30% IS BACK!', t, T.back, { y: 560, bg: '#ffd23f', edge: '#c8901a', until: T.neverGone - 0.05, size: 110 });
      badge(ctx, 'NEVER GONE', t, T.neverGone, { y: 560, bg: '#4dff8a', edge: '#1f9a4a', until: sc.T.end + 0.1, size: 110 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('riser', sc.T.at, { gain: -14 }); S('boom', T.back, { gain: -10 }); S('pin', T.neverGone); },
    review: (sc) => [sc.T.at + 0.5, T.back + 0.3, T.neverGone + 0.4],
  };

  VXKIT.scenes.end = {
    frame(sc, t) {
      const k = rise(t, sc.T.at, DURATION), P = O.phone;
      phoneFrost(P, 0); phoneXray(P, 0); drawScreen(P, 'home', t, { pct: 30 });
      const e = hookCam(0), s = orbit(ISL, 150, 52, A0 - 0.7, 38);
      const cam = camLerp(s, e, ease.inOutSine(k));
      // same snowfall as the hook's opening, shifted so the last frame matches the first (seamless replay)
      snowFall(O.snow, t - DURATION, [-48, 44, -44, 48, 60, -14], 0.35, 0.1, 8);
      O.sweat.userData.count(0);
      return { ...snowBase(t, 0), cam, focus: PHC, aperture: 12, hud: hud(t) };
    },
    ui(ctx, sc, t) { badge(ctx, 'FROZEN IN TRAFFIC', t, T.frozen - 0.1, { y: 560, bg: '#4db8ff', edge: '#1f6fb5', until: T.frozen + 1.5, size: 92 }); },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('pin', T.frozen); },
    review: (sc) => [T.frozen + 0.4, DURATION - 0.05],
  };
})();
