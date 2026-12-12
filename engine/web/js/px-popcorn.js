// "Why Popcorn Pops" (shorts/popcorn-bomb): every kernel is a pressure-cooker bomb, as an 8-bit game.
// hook (kernel with a lit fuse) -> water (x-ray: a drop inside) -> shell (SHIELD 100%, sealed pot) -> heat (pan, drop boils
// into steam) -> pressure (gauge to 9X, kernel swells and shakes) -> pop (cracks, flash, POP!) -> foam (puff grows, SET!)
// -> end (a pan of kernels popping, back to the fused kernel)
'use strict';

// ---------------------------------------------------------------- props

function pcBox(x, y, w, h, fill = 0, edge = 7) { rect(x, y, w, h, fill); frame(x, y, w, h, edge, 2); }
function pcBanner(str, y, col, s = 2, bg = 0, edge = 7) { const w = textW(str, s) + 16; pcBox(LW / 2 - w / 2, y - 6, w, 7 * s + 12, bg, edge); text(str, LW / 2, y, col, s, { align: 'center' }); }
function pcFlash(t, at, col = 7) { if (t >= at && t < at + 0.1) rect(0, 0, LW, LH, col); }
function pcStripes(a = 1, b = 0) { rect(0, 0, LW, LH, a); for (let y = 0; y < LH; y += 8) if ((y / 8) % 2) rect(0, y, LW, 4, b); }
function pcBurst(cx, cy, t, at, n = 30, cols = [7, 10, 9, 15], sp0 = 30, sp1 = 90) {
  const lt = t - at; if (lt < 0 || lt > 0.8) return;
  for (let i = 0; i < n; i++) {
    const a = hash(i * 3.1 + at) * TAU, sp = sp0 + hash(i * 5.7 + at) * sp1, k = pstep(lt);
    const s = Math.max(1, Math.round(4 - k * 5)); rect(cx + Math.cos(a) * sp * k, cy + Math.sin(a) * sp * k, s, s, cols[i % cols.length]);
  }
}
// the kernel: a rounded teardrop, point down; r = half width. o.xray shows the inside, o.swell scales it, o.crack 0-1
function pcKernel(cx, cy, r, o = {}) {
  cx = Math.round(cx); cy = Math.round(cy); r = Math.round(r * (1 + (o.swell || 0)));
  const top = cy - Math.round(r * 1.05), bot = cy + Math.round(r * 1.25);
  const half = (y) => { const v = (y - top) / (bot - top); return v < 0.45 ? r * Math.sqrt(Math.max(0, 1 - Math.pow((0.45 - v) / 0.45, 2))) : r * (1 - Math.pow((v - 0.45) / 0.55, 1.6) * 0.82); };
  for (let y = top - 1; y <= bot + 1; y++) { const w = Math.round(half(Math.min(bot, Math.max(top, y))) + 1); rect(cx - w, y, w * 2 + 1, 1, 0); }
  for (let y = top; y <= bot; y++) {
    const w = Math.round(half(y)); if (w <= 0) continue;
    const v = (y - top) / (bot - top);
    if (o.xray) { rect(cx - w, y, w * 2 + 1, 1, 9); const ins = w - (o.thick ?? 3); if (ins > 0 && v > 0.05 && v < 0.93) rect(cx - ins, y, ins * 2 + 1, 1, o.hot ? 14 : 15); }
    else { const tip = v > 0.88; rect(cx - w, y, w * 2 + 1, 1, tip ? 15 : 9); rect(cx - w, y, Math.max(1, Math.round(w * 0.22)), 1, tip ? 6 : 4); }
  }
  if (!o.xray) {    // the germ: a lighter teardrop patch, like a real corn kernel
    const gy0 = cy - Math.round(r * 0.35), gy1 = cy + Math.round(r * 0.75);
    for (let y = gy0; y <= gy1; y++) { const v = (y - gy0) / (gy1 - gy0), w = Math.round(r * 0.42 * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.08)) * (1 - v * 0.5)); if (w > 0) { rect(cx - w, y, w * 2 + 1, 1, 10); if (w > 2) rect(cx - w + 2, y, Math.max(1, w - 2), 1, 15); } }
    rect(cx + Math.round(r * 0.45), top + Math.round(r * 0.25), Math.max(2, Math.round(r * 0.12)), Math.max(3, Math.round(r * 0.28)), 10);
  }
  if (o.crack) {
    const n = Math.ceil(o.crack * 4);
    for (let i = 0; i < n; i++) { const a = -0.6 + i * 0.5; let x = cx, y = cy - r * 0.2; for (let k = 0; k < 4; k++) { const nx = x + Math.cos(a + (k % 2 ? 0.5 : -0.4)) * r * 0.25, ny = y + Math.sin(a + (k % 2 ? 0.5 : -0.4)) * r * 0.25 - r * 0.1; line(x, y, nx, ny, 0); x = nx; y = ny; } }
  }
}
// popped popcorn: a cloud of puffs, k = 0-1 growth
function pcPuff(cx, cy, r, k = 1, seed = 1) {
  if (k <= 0) return;
  const R = Math.max(2, Math.round(r * k));
  const blobs = Array.from({ length: 7 }, (_, i) => { const a = hash(i * 2.3 + seed) * TAU, d = R * (i ? 0.55 : 0); return [cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.8, Math.round(R * (i ? 0.5 + hash(i + seed) * 0.15 : 0.6))]; });
  for (const [x, y, rr] of blobs) disc(x, y, rr + 1, 0);
  for (const [x, y, rr] of blobs) disc(x, y, rr, 7);
  for (const [x, y, rr] of blobs) { if (rr > 3) { disc(x + 1, y + Math.round(rr * 0.35), Math.round(rr * 0.5), 15); px(x - Math.round(rr / 3), y - Math.round(rr / 3), 6); } }
  if (R > 8) { rect(cx - 2, cy + Math.round(R * 0.5), 5, 3, 9); rect(cx - 1, cy + Math.round(R * 0.5) + 3, 3, 2, 10); }
}
function pcFuse(x, y, t) {   // a cartoon fuse with a fizzing spark on top of the kernel
  for (const [a, b, c2, d] of [[0, 0, 8, -14], [8, -14, 6, -26], [6, -26, 14, -36]]) { line(x + a, y + b, x + c2, y + d, 6); line(x + a + 1, y + b, x + c2 + 1, y + d, 5); }
  const sx = x + 14, sy = y - 40, f = Math.floor(t * STEP);
  disc(sx, sy, 4, 10); px(sx, sy, 7);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + f * 0.9, d = 6 + ((f + i) % 3) * 3; rect(sx + Math.cos(a) * d, sy + Math.sin(a) * d, 2, 2, i % 2 ? 9 : 8); }
}
function pcDrop(x, y, s = 4) { x = Math.round(x); y = Math.round(y); disc(x, y, s, 12); for (let j = 1; j <= s + 1; j++) rect(x - Math.floor((s + 1 - j) * 0.7), y - s - j + 1, Math.floor((s + 1 - j) * 1.4) + 1, 1, 12); px(x - 1, y - 1, 7); }
function pcGauge(x, y, w, k, label, col) {
  text(label, x, y, 7, 1); frame(x, y + 10, w, 14, 7); rect(x + 2, y + 12, Math.max(0, Math.round((w - 4) * clamp(k))), 10, col);
}
function pcPan(cx, y, t, flame = 1) {   // frying pan side view + gas flames under it
  rect(cx - 90, y, 180, 8, 5); rect(cx - 86, y + 8, 172, 4, 0); rect(cx + 90, y + 2, 60, 5, 0); rect(cx + 96, y + 3, 50, 3, 4);
  if (flame > 0) for (let i = 0; i < 9; i++) { const fx = cx - 72 + i * 18, h = 10 + Math.round((Math.sin(pstep(t) * 11 + i * 1.7) * 0.5 + 0.5) * 10 * flame); rect(fx - 3, y + 14 + 18 - h, 7, h, 12); rect(fx - 1, y + 14 + 18 - h + 3, 3, h - 3, 7); }
  rect(cx - 90, y + 34, 180, 6, 5);
}

// ---------------------------------------------------------------- scenes

PXKIT.scenes.hook = {
  prep(sc) { Object.assign(sc.T, { bomb: cue('tiny bomb') }); },
  sfx(sc, S) { const T = sc.T; S('type', 0.05, { dur: T.bomb, gain: -16 }); S('stamp', T.bomb, { gain: -10 }); },
  review: (sc) => [0.05, sc.T.bomb + 0.3],
  draw(sc, t) {
    const T = sc.T;
    pcStripes(1, 0);
    const shake = t >= T.bomb ? (Math.floor(t * STEP) % 2 ? 2 : -2) : 0;
    pcKernel(LW / 2 + shake, 250, 56);
    pcFuse(LW / 2 + shake + 4, 194, t);
    text('EVERY KERNEL', LW / 2, 24, 7, 3, { align: 'center', shadow: 2 });
    if (t >= T.bomb - 0.05) rainbow('IS A TINY BOMB!', LW / 2, 70, 2, t); else text('IS A...', LW / 2, 70, 6, 2, { align: 'center' });
    pcBox(60, 352, 150, 24, 0, 8); text('DANGER', LW / 2, 360, blink(t, 2) ? 8 : 2, 1, { align: 'center' });
  },
};

PXKIT.scenes.water = {
  prep(sc) { Object.assign(sc.T, { inside: cue('Inside'), water: cue('water') }); },
  sfx(sc, S) { const T = sc.T; S('whooshDown', T.at + 0.05, { gain: -11 }); S('zip', T.water, { gain: -10 }); S('pin', T.water + 0.3, { gain: -12 }); },
  review: (sc) => [sc.T.at + 0.4, sc.T.water + 0.4],
  draw(sc, t, lt) {
    const T = sc.T;
    pcStripes(1, 0);
    const z = ease.out(clamp(lt / 0.4));
    pcKernel(LW / 2, 250, lerp(56, 92, z), { xray: true, thick: 5 });
    if (t >= T.water - 0.05) { const b = Math.round(Math.sin(pstep(t) * 5) * 2); pcDrop(LW / 2, 262 + b, Math.round(lerp(3, 12, ease.out(clamp((t - T.water) / 0.3))))); }
    pcBanner('X-RAY', 40, 12, 3, 0, 12);
    if (t >= T.water - 0.05) { pcBanner('WATER INSIDE!', 380, 12, 2, 0, 12); line(LW / 2 + 16, 262, 210, 340, 12); }
    else text('SOFT STARCH', LW / 2, 380, 15, 2, { align: 'center' });
  },
};

PXKIT.scenes.shell = {
  prep(sc) { Object.assign(sc.T, { tough: cue('super tough'), pot: cue('sealed pot') }); },
  sfx(sc, S) { const T = sc.T; S('stamp', T.tough, { gain: -10 }); S('slap', T.tough + 0.25, { gain: -12 }); S('pin', T.pot, { gain: -11 }); },
  review: (sc) => [sc.T.tough + 0.3, sc.T.pot + 0.4],
  draw(sc, t, lt) {
    const T = sc.T, pot = t >= T.pot - 0.05;
    pcStripes(1, 0);
    if (!pot) {
      pcKernel(LW / 2, 240, 80, { xray: true, thick: t >= T.tough - 0.05 ? 10 : 5 });
      pcDrop(LW / 2, 252, 12);
      if (t >= T.tough - 0.05) { if (blink(t, 4)) { frame(LW / 2 - 86, 150, 172, 200, 9, 2); } pcBanner('SHELL: SUPER TOUGH', 40, 9, 2, 0, 9); }
      else pcBanner('THE SHELL', 40, 9, 3, 0, 9);
      pcGauge(40, 372, 190, 1, 'SHIELD 100%', 11);
    } else {
      // a sealed pressure pot with the kernel's water inside
      const cx = LW / 2, cy = 250;
      rect(cx - 70, cy - 40, 140, 100, 0); rect(cx - 68, cy - 38, 136, 96, 6); rect(cx - 68, cy - 38, 18, 96, 7); rect(cx + 50, cy - 38, 18, 96, 5);
      rect(cx - 80, cy - 52, 160, 14, 0); rect(cx - 78, cy - 50, 156, 10, 5); rect(cx - 10, cy - 64, 20, 12, 0); rect(cx - 8, cy - 62, 16, 10, 8);
      rect(cx - 96, cy - 20, 28, 8, 0); rect(cx + 68, cy - 20, 28, 8, 0);
      for (const x of [cx - 74, cx + 66]) { rect(x, cy - 54, 8, 20, 10); frame(x, cy - 54, 8, 20, 0); }
      pcDrop(cx, cy + 20, 12);
      pcBanner('LIKE A SEALED POT', 40, 7, 2);
      text('NOTHING GETS OUT', LW / 2, 372, 10, 2, { align: 'center' });
    }
  },
};

PXKIT.scenes.heat = {
  prep(sc) { Object.assign(sc.T, { heat: cue('Heat it'), steam: cue('steam') }); },
  sfx(sc, S) { const T = sc.T; S('marker', T.heat, { dur: T.end - T.heat, gain: -15 }); S('riser', T.heat + 0.2, { dur: T.steam - T.heat, gain: -15 }); S('whoosh', T.steam, { gain: -10 }); },
  review: (sc) => [sc.T.heat + 0.5, sc.T.steam + 0.4],
  draw(sc, t, lt) {
    const T = sc.T, st = clamp((t - T.steam + 0.1) / 0.5);
    pcStripes(1, 0);
    pcPan(LW / 2, 330, t, t >= T.heat ? 1 : 0.3);
    const b = t >= T.steam ? (Math.floor(t * STEP) % 2 ? 1 : -1) : 0;
    pcKernel(LW / 2 + b, 222, 78, { xray: true, thick: 9, hot: t >= T.steam });
    if (st < 1) pcDrop(LW / 2, 234, Math.round(12 * (1 - st) + 1));
    if (st > 0) for (let i = 0; i < 26; i++) {      // steam bouncing around inside
      const a = hash(i * 3.3) * TAU + pstep(t) * (2 + hash(i) * 3), d = 16 + 44 * st * hash(i * 1.7);
      rect(LW / 2 + Math.cos(a) * d * 0.9, 234 + Math.sin(a) * d * 1.1, 2, 2, 7);
    }
    const temp = Math.round(lerp(20, 180, clamp((t - T.heat) / (T.end - T.heat))));
    pcBox(16, 20, 238, 40, 0, 7); text('TEMP', 28, 33, 7, 2); text(temp + 'C', 242, 33, temp > 100 ? 8 : 10, 2, { align: 'right' });
    if (t >= T.steam - 0.05) rainbow('STEAM!', LW / 2, 84, 4, t); else if (t >= T.heat) pcBanner('HEAT IT UP', 84, 9, 2, 0, 9);
  },
};

PXKIT.scenes.pressure = {
  prep(sc) { Object.assign(sc.T, { b1: cue('pressure builds'), b2: cue('builds#2'), nine: cue('nine times'), air: cue('air around') }); mark(sc.T.air, 0.3); },
  sfx(sc, S) { const T = sc.T; S('riser', T.b1, { dur: T.nine - T.b1, gain: -13 }); S('buzz', T.b2, { gain: -13 }); S('stamp', T.nine, { gain: -9 }); S('buzz', T.nine + 0.4, { gain: -13 }); S('pin', T.air, { gain: -11 }); },
  review: (sc) => [sc.T.b1 + 0.3, sc.T.b2 + 0.3, sc.T.nine + 0.5],
  draw(sc, t, lt) {
    const T = sc.T, k = clamp((t - T.b1) / (T.nine - T.b1 + 0.2)), n = Math.max(1, Math.round(1 + 8 * k));
    pcStripes(k > 0.7 ? 2 : 1, 0);
    const sh = Math.round(k * 4), b = Math.floor(t * STEP) % 2 ? sh : -sh;
    pcKernel(LW / 2 + b, 236, 78, { xray: true, thick: 9, hot: true, swell: 0.12 * k });
    for (let i = 0; i < 40; i++) { const a = hash(i * 3.3) * TAU + pstep(t) * (4 + 6 * k), d = 10 + 56 * hash(i * 1.7); rect(LW / 2 + b + Math.cos(a) * d * 0.9, 248 + Math.sin(a) * d * 1.1, 2, 2, 7); }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, r0 = 100 + (pstep(t) * 40 % 14); if (k > 0.2) { rect(LW / 2 + Math.cos(a) * r0, 248 + Math.sin(a) * r0 * 1.15, 3, 3, 8); } }
    pcBox(16, 20, 238, 70, 0, 7); text('PRESSURE', LW / 2, 30, 7, 1, { align: 'center' });
    text(n + 'X AIR', LW / 2, 48, n >= 9 ? 8 : 10, 4, { align: 'center', shadow: 2 });
    if (t >= T.nine - 0.05 && blink(t, 4)) frame(0, 0, LW, LH, 8, 4);
    pcGauge(40, 372, 190, k, n >= 9 ? 'DANGER!' : 'BUILDING...', k > 0.7 ? 8 : 9);
    if (t >= T.air - 0.05) { pcBox(150, 300, 110, 50, 0, 12); text('YOUR AIR', 205, 308, 12, 1, { align: 'center' }); text('1X', 205, 324, 12, 2, { align: 'center' }); }
  },
};

PXKIT.scenes.pop = {
  prep(sc) { Object.assign(sc.T, { cant: cue("can't take"), pop: cue('Pop') }); },
  sfx(sc, S) { const T = sc.T; S('glitch', T.cant, { gain: -12 }); S('buzz', T.cant + 0.2, { gain: -12 }); S('boom', T.pop, { gain: -7 }); S('pin', T.pop + 0.1, { gain: -12 }); },
  review: (sc) => [sc.T.cant + 0.4, sc.T.pop + 0.05, sc.T.pop + 0.4],
  draw(sc, t, lt) {
    const T = sc.T, popped = t >= T.pop - 0.03;
    pcStripes(popped ? 2 : 1, 0);
    if (!popped) {
      const b = Math.floor(t * STEP) % 2 ? 4 : -4;
      pcKernel(LW / 2 + b, 236, 78, { swell: 0.14, crack: clamp((t - T.cant) / (T.pop - T.cant)) });
      pcBanner('SHELL: 1%', 40, 8, 3, 0, 8);
      pcGauge(40, 372, 190, 1 - clamp((t - T.at) / (T.pop - T.at)) * 0.99, 'SHIELD', 8);
    } else {
      pcBurst(LW / 2, 240, t, T.pop, 40, [7, 10, 9, 15], 40, 120);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3, k = clamp((t - T.pop) / 0.6), d = 30 + 110 * ease.out(k); rect(LW / 2 + Math.cos(a) * d - 4, 240 + Math.sin(a) * d - 3, 8, 5, 9); rect(LW / 2 + Math.cos(a) * d - 4, 240 + Math.sin(a) * d - 3, 8, 2, 10); }
      pcPuff(LW / 2, 240, 66, ease.out(clamp((t - T.pop) / 0.25)), 3);
      rainbow('POP!', LW / 2, 60, 6, t);
    }
    pcFlash(t, T.pop, 7);
  },
};

PXKIT.scenes.foam = {
  prep(sc) { Object.assign(sc.T, { soft: cue('soft stuff'), foam: cue('fluffy foam'), freezes: cue('freezes') }); },
  sfx(sc, S) { const T = sc.T; S('whoosh', T.soft, { gain: -12 }); S('zip', T.foam, { gain: -11 }); S('stamp', T.freezes, { gain: -10 }); S('pin', T.freezes + 0.3, { gain: -12 }); },
  review: (sc) => [sc.T.soft + 0.4, sc.T.foam + 0.4, sc.T.freezes + 0.4],
  draw(sc, t, lt) {
    const T = sc.T, set = t >= T.freezes - 0.05;
    pcStripes(1, 0);
    // zoom into the foam: bubbles of starch growing, then they set
    const g = ease.out(clamp((t - T.soft) / (T.foam - T.soft + 0.4)));
    for (let i = 0; i < 26; i++) {
      const x = 30 + hash(i * 2.1) * 210, y = 120 + hash(i * 4.7) * 230, r = Math.round((5 + hash(i) * 12) * g);
      if (r < 1) continue;
      const wob = set ? 0 : Math.round(Math.sin(pstep(t) * 7 + i) * 1);
      disc(x, y, r + 1 + wob, 6); disc(x, y, r + wob, 15); disc(x - r / 3, y - r / 3, Math.max(1, Math.round(r / 3)), 7);
    }
    if (set) for (let i = 0; i < 10; i++) { const x = 30 + hash(i * 6.1) * 210, y = 120 + hash(i * 3.9) * 230; if (blink(t + i * 0.1, 3)) { rect(x - 3, y, 7, 1, 12); rect(x, y - 3, 1, 7, 12); } }
    pcBanner(t >= T.foam - 0.05 ? 'FLUFFY FOAM' : 'STARCH BURSTS OUT', 40, 15, 2, 0, 15);
    if (set) { pcBox(40, 360, 190, 34, 12, 7); text('SET! FROZEN IN', LW / 2, 371, 7, 2, { align: 'center' }); }
    pcFlash(t, T.freezes, 12);
  },
};

const PC_PAN = Array.from({ length: 9 }, (_, i) => ({ x: 70 + (i % 5) * 32 + (i >= 5 ? 16 : 0), y: i >= 5 ? 300 : 318, d: hash(i * 3.9) }));
PXKIT.scenes.end = {
  prep(sc) {
    const T = Object.assign(sc.T, { bomb: cue('tiny bomb#2') });
    T.back = T.bomb - 0.25;   // cut back to the fused kernel for the loop
    T.pops = PC_PAN.map((p) => T.at + 0.2 + p.d * (T.back - T.at - 0.4));
  },
  sfx(sc, S) { const T = sc.T; T.pops.forEach((p, i) => S(i % 3 ? 'pin' : 'boom', p, { gain: i % 3 ? -15 : -13 })); S('stamp', T.bomb, { gain: -10 }); S('type', T.back, { dur: DURATION - T.back, gain: -16 }); },
  review: (sc) => [sc.T.at + 0.6, sc.T.back - 0.2, sc.T.bomb + 0.3, DURATION - 0.1],
  draw(sc, t) {
    const T = sc.T;
    if (t < T.back) {
      pcStripes(1, 0);
      pcPan(LW / 2, 330, t, 1);
      PC_PAN.forEach((p, i) => {
        const at = T.pops[i];
        if (t < at) { const b = Math.floor(t * STEP + i) % 2 ? 1 : -1; pcKernel(p.x + b, p.y, 10); }
        else { const k = clamp((t - at) / 0.25), hop = Math.round(Math.sin(clamp((t - at) / 0.5) * Math.PI) * 40); pcBurst(p.x, p.y, t, at, 12, [7, 10], 10, 30); pcPuff(p.x, p.y - hop, 16, ease.out(k), i); }
      });
      text("THAT'S WHY", LW / 2, 24, 7, 3, { align: 'center', shadow: 2 });
      text('POP! POP! POP!', LW / 2, 70, 10, 2, { align: 'center' });
      return;
    }
    // same frame as the hook: the fused kernel
    PXKIT.scenes.hook.draw({ T: { bomb: T.bomb } }, t);
  },
};
