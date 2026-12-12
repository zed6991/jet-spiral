// "Your Microwave Doesn't Cook Food" (shorts/microwave-shake): how a microwave heats food, as an 8-bit game.
// Water molecules are red-and-white "Mickey" sprites with + and - ends that flip with the waves.
// hook (oven, IT SHAKES IT!) -> magnetron (x-ray, wave gun) -> water (foods fill with water) -> magnet (H2O, + and -)
// -> flip (field arrows flip, BILLIONS/SEC) -> spin (grid of spinning molecules, SPIN X3) -> heat (bumping, thermometer)
// -> door (mesh holes block the big wave, light gets through) -> end (back to the oven, last frame = first frame)
'use strict';

// ---------------------------------------------------------------- props

function mwBox(x, y, w, h, fill = 0, edge = 7) { rect(x, y, w, h, fill); frame(x, y, w, h, edge, 2); }
function mwBanner(str, y, col, s = 2, bg = 0, edge = 7) { const w = textW(str, s) + 16; mwBox(LW / 2 - w / 2, y - 6, w, 7 * s + 12, bg, edge); text(str, LW / 2, y, col, s, { align: 'center' }); }
function mwFlash(t, at, col = 7) { if (t >= at && t < at + 0.1) rect(0, 0, LW, LH, col); }
function mwStripes(col = 1, alt = 0) { rect(0, 0, LW, LH, col); for (let y = 0; y < LH; y += 8) if ((y / 8) % 2) rect(0, y, LW, 4, alt); }
function mwBurst(cx, cy, t, at, n = 24, cols = [10, 9, 8, 7]) {
  const lt = t - at; if (lt < 0 || lt > 0.7) return;
  for (let i = 0; i < n; i++) {
    const a = hash(i * 3.1 + at) * TAU, sp = 24 + hash(i * 5.7 + at) * 60, k = pstep(lt);
    const s = Math.max(1, Math.round(3 - k * 4)); rect(cx + Math.cos(a) * sp * k, cy + Math.sin(a) * sp * k, s, s, cols[i % cols.length]);
  }
}
function mwPlus(x, y, t, at, str, col = 10) { const lt = t - at; if (lt < 0 || lt > 0.5) return; text(str, x, y - Math.round(pstep(lt) * 24), col, 1, { align: 'center', shadow: 0 }); }

// sine wave drawn as chunky 2px dots; ph in radians
function mwWave(x0, x1, y, amp, wl, ph, col, th = 2) {
  for (let x = x0; x < x1; x += 2) rect(x, y + Math.round(Math.sin(((x - x0) / wl) * TAU - ph) * amp), 2, th, col);
}
// steam wisps rising from (cx, y)
function mwSteam(cx, y, t, n = 3, h = 30) {
  for (let i = 0; i < n; i++) {
    const x0 = cx + (i - (n - 1) / 2) * 12, k = ((pstep(t) * 0.9 + i * 0.33) % 1);
    for (let j = 0; j < 5; j++) { const yy = y - k * h - j * 4; if (yy > y - h - 10) rect(x0 + Math.round(Math.sin(yy / 5 + i) * 3), yy, 2, 3, j < 2 ? 7 : 6); }
  }
}
// soup bowl, y = rim; shake = sideways jitter in px
function mwBowl(cx, y, w, t, shake = 0) {
  if (shake) cx += Math.floor(t * STEP) % 2 ? shake : -shake;
  for (let j = 0; j < 14; j++) { const ww = Math.round(w * (1 - (j / 14) * (j / 14) * 0.45)); rect(cx - ww / 2, y + j, ww, 1, 8); }
  rect(cx - w / 2 + 3, y + 3, 4, 6, 14);
  rect(cx - w * 0.28, y + 14, w * 0.56, 3, 2);
  rect(cx - w / 2, y - 2, w, 3, 9); rect(cx - w / 2 + 3, y - 3, w - 6, 1, 10);
  for (let i = 0; i < 3; i++) rect(cx - w / 3 + i * (w / 3), y - 1, 4, 1, 4);
}
// pizza slice (point down), x/y = top-left of the crust
function mwPizza(x, y, w) {
  const h = Math.round(w * 1.1);
  for (let j = 0; j < h; j++) { const ww = Math.round(w * (1 - j / h)); rect(x + (w - ww) / 2, y + j, ww, 1, j < 5 ? 4 : 10); }
  for (const [a, b] of [[0.35, 0.3], [0.62, 0.42], [0.48, 0.62]]) disc(x + w * a, y + h * b, 3, 8);
}
// bread loaf, x/y = top-left
function mwBread(x, y, w) {
  const h = Math.round(w * 0.6);
  disc(x + w / 2, y + h * 0.35, Math.round(w * 0.42), 4); rect(x, y + h * 0.35, w, h * 0.65, 4);
  disc(x + w / 2, y + h * 0.35 + 2, Math.round(w * 0.36), 15); rect(x + 4, y + h * 0.35 + 2, w - 8, h * 0.65 - 6, 15);
}
// water drop
function mwDrop(x, y, s = 4) { x = Math.round(x); y = Math.round(y); disc(x, y, s, 12); for (let j = 1; j <= s + 1; j++) rect(x - Math.floor((s + 1 - j) * 0.7), y - s - j + 1, Math.floor((s + 1 - j) * 1.4) + 1, 1, 12); px(x - 1, y - 1, 7); }
// thermometer, k = 0-1 fill
function mwTherm(x, y, h, k) {
  rect(x - 1, y - 1, 12, h + 2, 0); rect(x, y, 10, h, 7); rect(x + 3, y + 3, 4, h - 6, 1);
  const f = Math.round((h - 6) * clamp(k)); rect(x + 3, y + h - 3 - f, 4, f, 8);
  for (let i = 1; i < 5; i++) rect(x + 10, y + (h / 5) * i, 3, 1, 7);
  disc(x + 5, y + h + 6, 9, 0); disc(x + 5, y + h + 6, 8, 8); px(x + 2, y + h + 3, 14);
}
// the magnetron: copper block with cooling fins and an antenna pointing down
function mwMagnetron(x, y) {
  for (let i = 0; i < 6; i++) { rect(x - 8, y + 2 + i * 7, 50, 4, 0); rect(x - 7, y + 3 + i * 7, 48, 2, 9); }
  rect(x, y, 34, 44, 0); rect(x + 1, y + 1, 32, 42, 4); rect(x + 2, y + 2, 4, 40, 9);
  rect(x + 9, y + 12, 16, 18, 5); disc(x + 17, y + 21, 5, 13); disc(x + 17, y + 21, 2, 7);
  rect(x + 14, y + 44, 6, 10, 0); rect(x + 15, y + 44, 4, 9, 6);
}

// water molecule: red O, two white H at +-52 deg around ang (ang points from O towards the H side)
function mwMol(cx, cy, r, ang, o = {}) {
  cx = Math.round(cx); cy = Math.round(cy);
  const hr = Math.max(2, Math.round(r * 0.6)), d = r * 1.08;
  const hs = [-0.91, 0.91].map((s) => [cx + Math.round(Math.cos(ang + s) * d), cy + Math.round(Math.sin(ang + s) * d)]);
  for (const [x, y] of hs) disc(x, y, hr + 1, 0);
  disc(cx, cy, r + 1, 0);
  for (const [x, y] of hs) { disc(x, y, hr, 7); if (hr >= 4) px(x - 1, y - Math.round(hr / 2), 6); }
  disc(cx, cy, r, o.hot ? 9 : 8); if (r >= 5) { rect(cx - Math.round(r / 2), cy - Math.round(r / 2), 2, 2, 14); }
  if (o.signs) {
    const s = o.signs, far = d + hr + 4 + 4 * s;
    text('+', cx + Math.cos(ang) * far, cy + Math.sin(ang) * far - 3.5 * s, 11, s, { align: 'center', shadow: 0 });
    text('-', cx - Math.cos(ang) * (r + 4 + 4 * s), cy - Math.sin(ang) * (r + 4 + 4 * s) - 3.5 * s, 12, s, { align: 'center', shadow: 0 });
  }
}

// the microwave oven: door window on the left, keypad on the right. o.on lights it; o.inside(wx, wy, ww, wh) draws contents
function mwOven(x, y, w, h, t, o = {}) {
  rect(x + 6, y + h, w - 12, 5, 0); rect(x + 10, y + h, 10, 8, 5); rect(x + w - 20, y + h, 10, 8, 5);
  rect(x, y, w, h, 6); frame(x, y, w, h, 0, 2); rect(x + 2, y + 2, w - 4, 3, 7); rect(x + 2, y + h - 6, w - 4, 4, 5);
  const pw = Math.round(w * 0.27), dx = x + 8, dy = y + 10, dw = w - pw - 22, dh = h - 22;
  rect(dx, dy, dw, dh, 5); frame(dx, dy, dw, dh, 0, 2);
  const wx = dx + 8, wy = dy + 8, ww = dw - 16, wh = dh - 16;
  rect(wx, wy, ww, wh, o.on ? 9 : 0);
  if (o.on) { rect(wx, wy, ww, 3, 10); rect(wx, wy + wh - 6, ww, 6, 4); }
  if (o.inside) { const l = PX.l; l.save(); l.beginPath(); l.rect(wx, wy, ww, wh); l.clip(); o.inside(wx, wy, ww, wh); l.restore(); }
  for (let yy = wy + 1; yy < wy + wh; yy += 4) for (let xx = wx + 1 + ((yy - wy) % 8 ? 2 : 0); xx < wx + ww; xx += 4) px(xx, yy, o.on ? 4 : 1);
  rect(wx + 4, wy + 4, 3, 10, 7); rect(wx + 9, wy + 4, 2, 6, 7);
  rect(dx + dw - 5, dy + dh / 2 - 16, 3, 32, 0);
  const px0 = x + w - pw - 8;
  rect(px0, dy, pw, dh, 5); frame(px0, dy, pw, dh, 0, 2);
  rect(px0 + 4, dy + 5, pw - 8, 15, 0); text(o.disp ?? '0:30', px0 + pw / 2, dy + 9, 11, 1, { align: 'center' });
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) rect(px0 + 6 + c * Math.floor((pw - 10) / 3), dy + 28 + r * 11, Math.floor((pw - 10) / 3) - 3, 7, r === 3 && c === 2 ? 11 : 6);
  rect(px0 + 6, dy + 74, pw - 12, 9, o.on ? 11 : 3);
  if (o.on && blink(t, 3)) rect(px0 + 6, dy + 74, pw - 12, 9, 3);
}
// a running display time, counting down from 0:30 at t0
const mwDisp = (t, t0) => { const s = Math.max(0, 30 - Math.floor(Math.max(0, t - t0))); return `0:${String(s).padStart(2, '0')}`; };

// ---------------------------------------------------------------- scenes

// shared by the hook and the ending: the oven running, bowl shaking inside
function mwOvenScene(t, T) {
  mwStripes(1, 0);
  const sh = t >= T.shake ? 2 : 1;
  mwOven(15, 130, 240, 170, t, {
    on: true, disp: mwDisp(t, T.t0 ?? 0),
    inside: (wx, wy, ww, wh) => {
      mwWave(wx, wx + ww, wy + 16, 4, 26, pstep(t) * 9, 10, 1); mwWave(wx, wx + ww, wy + 30, 4, 26, pstep(t) * 9 + 2, 10, 1);
      mwBowl(wx + ww / 2, wy + wh - 30, 62, t, sh); mwSteam(wx + ww / 2, wy + wh - 34, t, 3, 28);
    },
  });
  if (t >= T.shake - 0.05) { for (const [x, y] of [[8, 150], [8, 250], [262, 160], [262, 260]]) if (blink(t, 4)) { rect(x - 3, y, 6, 2, 10); rect(x - 2, y + 8, 4, 2, 10); } }
}

PXKIT.scenes.hook = {
  prep(sc) { Object.assign(sc.T, { cook: cue('cook'), shake: cue('shakes'), t0: 0 }); },
  sfx(sc, S) { const T = sc.T; S('marker', 0.0, { dur: T.end, gain: -17 }); S('buzz', T.cook, { gain: -11 }); S('stamp', T.shake, { gain: -10 }); },
  review: (sc) => [0.05, sc.T.cook + 0.2, sc.T.shake + 0.3],
  draw(sc, t) {
    const T = sc.T;
    mwOvenScene(t, T);
    text('YOUR MICROWAVE', LW / 2, 22, 7, 3, { align: 'center', shadow: 2 });
    if (t >= T.shake - 0.05) rainbow('IT SHAKES IT!', LW / 2, 68, 3, t);
    else { text("DOESN'T COOK", LW / 2, 64, 6, 2, { align: 'center' }); if (t >= T.cook - 0.05) { line(50, 70, 220, 74, 8); line(50, 71, 220, 75, 8); } }
    mwFlash(t, T.shake, 7);
  },
};

PXKIT.scenes.magnetron = {
  prep(sc) { Object.assign(sc.T, { mag: cue('magnetron'), shoots: cue('shoots'), inv: cue('invisible') }); },
  sfx(sc, S) { const T = sc.T; S('whoosh', T.at + 0.05, { gain: -12 }); S('pin', T.mag, { gain: -11 }); S('riser', T.shoots - 0.3, { dur: 0.4, gain: -14 }); S('glitch', T.shoots, { gain: -12 }); S('type', T.shoots, { dur: T.end - T.shoots, gain: -16 }); },
  review: (sc) => [sc.T.at + 0.4, sc.T.mag + 0.4, sc.T.inv + 0.3],
  draw(sc, t, lt) {
    const T = sc.T;
    mwStripes(1, 0);
    // x-ray cutaway: chamber walls, magnetron up in the corner
    const cx0 = 22, cy0 = 120, cw = 226, ch = 230;
    mwBox(cx0, cy0, cw, ch, 0, 12); frame(cx0 + 4, cy0 + 4, cw - 8, ch - 8, 13);
    for (let i = 0; i < 6; i++) rect(cx0 + 10 + i * 40, cy0 - 6, 20, 4, 13);
    mwMagnetron(cx0 + cw - 60, cy0 + 12);
    const fire = t >= T.shoots - 0.05, ax = cx0 + cw - 43, ay = cy0 + 66;
    if (fire) {
      const ghost = t >= T.inv - 0.05 && !blink(t, 3);   // "invisible": the waves flicker to a ghostly colour
      for (let i = 0; i < 4; i++) mwWave(cx0 + 8, ax, ay + 18 + i * 34, 7, 30, pstep(t) * 14 + i, ghost ? 13 : i % 2 ? 10 : 9, 2);
      mwBurst(ax, ay, t, T.shoots, 20, [10, 9, 7]);
      if (blink(t, 6)) disc(ax, ay + 4, 4, 10);
    }
    mwBowl(cx0 + cw / 2 - 20, cy0 + ch - 34, 70, t, fire ? 1 : 0);
    rect(cx0 + 20, cy0 + ch - 16, cw - 40, 4, 6);
    // labels
    if (t >= T.mag - 0.05) { mwBanner('MAGNETRON', 40, 9, 3, 0, 9); line(LW / 2 + 40, 66, ax, cy0 + 12, 9); line(LW / 2 + 41, 66, ax + 1, cy0 + 12, 9); }
    else mwBanner('X-RAY VIEW', 40, 12, 3, 0, 12);
    if (t >= T.inv - 0.05) mwBanner('WAVE GUN!', 88, 10, 2, 0, 10);
    mwFlash(t, T.shoots, 10);
  },
};

const MW_FOODS = [{ kind: 'bowl', x: 52, lvl: 0.9 }, { kind: 'pizza', x: 135, lvl: 0.5 }, { kind: 'bread', x: 218, lvl: 0.35 }];
PXKIT.scenes.water = {
  prep(sc) { Object.assign(sc.T, { food: cue('food#2'), water: cue('water'), it: cue('it#2') }); },
  sfx(sc, S) { const T = sc.T; S('whoosh', T.at, { gain: -12 }); S('zip', T.water, { gain: -10 }); S('zip', T.water + 0.2, { gain: -12 }); S('zip', T.water + 0.4, { gain: -14 }); S('pin', T.it, { gain: -11 }); },
  review: (sc) => [sc.T.at + 0.4, sc.T.water + 0.5],
  draw(sc, t, lt) {
    const T = sc.T;
    mwStripes(1, 0);
    mwBanner('YOUR FOOD', 40, 7, 3);
    MW_FOODS.forEach((f, i) => {
      const pop = ease.out(clamp((lt - i * 0.12) / 0.3)), y = 200 - Math.round((1 - pop) * 40);
      if (pop <= 0) return;
      if (f.kind === 'bowl') mwBowl(f.x, y + 20, 56, t); else if (f.kind === 'pizza') mwPizza(f.x - 24, y - 6, 48); else mwBread(f.x - 26, y, 52);
      text(f.kind === 'bowl' ? 'SOUP' : f.kind.toUpperCase(), f.x, 252, 7, 1, { align: 'center' });
      // water meter under each food
      const k = clamp((t - T.water - i * 0.2) / 0.5) * f.lvl;
      frame(f.x - 22, 266, 44, 80, 7); rect(f.x - 20, 344 - Math.round(76 * k), 40, Math.round(76 * k), 12);
      if (k > 0) { mwWave(f.x - 20, f.x + 20, 343 - Math.round(76 * k), 1, 14, pstep(t) * 8, 7, 1); }
      if (t >= T.water - 0.1 && t < T.water + 0.7 + i * 0.2) { const dk = clamp((t - T.water + 0.1 - i * 0.2) / 0.4); if (dk > 0 && dk < 1) mwDrop(f.x, 90 + dk * 170, 5); }
    });
    text('WATER', 52 - 22, 352, 12, 1);
    if (t >= T.water - 0.05) mwBanner('FULL OF WATER!', 98, 12, 2, 0, 12);
  },
};

PXKIT.scenes.magnet = {
  prep(sc) { Object.assign(sc.T, { every: cue('every'), magnet: cue('tiny magnet') }); },
  sfx(sc, S) { const T = sc.T; S('whooshDown', T.at + 0.05, { gain: -11 }); S('pin', T.every + 0.3, { gain: -12 }); S('stamp', T.magnet, { gain: -10 }); S('pin', T.magnet + 0.35, { gain: -12 }); },
  review: (sc) => [sc.T.at + 0.5, sc.T.magnet + 0.4],
  draw(sc, t, lt) {
    const T = sc.T, z = ease.out(clamp(lt / 0.5)), mag = t >= T.magnet - 0.05;
    mwStripes(2, 1);
    for (let i = 0; i < 22; i++) { const x = (hash(i * 3.3) * LW + pstep(t) * 6 * (i % 3)) % LW, y = 110 + hash(i * 7.1) * 290; mwMol(x, y, 3, hash(i) * TAU + pstep(t) * (i % 2 ? 1 : -1)); }
    const r = Math.round(6 + 28 * z), wob = Math.sin(pstep(t) * 4) * 0.15;
    disc(LW / 2, 240, r * 2 + 18, 1); for (let a = 0; a < 48; a++) { const ang = (a / 48) * TAU; rect(LW / 2 + Math.cos(ang) * (r * 2 + 18) - 1, 240 + Math.sin(ang) * (r * 2 + 18) - 1, 3, 3, 7); }
    mwMol(LW / 2 - 6, 240, r, -Math.PI / 2 + wob, { signs: mag ? 3 : 0 });
    mwBanner('SUPER ZOOM', 40, 12, 2);
    text('WATER  =  H2O', LW / 2, 74, 7, 1, { align: 'center' });
    if (mag) {
      mwBanner('TINY MAGNET!', 350, 10, 3, 0, 10);
      if (blink(t, 4)) frame(LW / 2 - r * 2 - 18, 240 - r * 2 - 18, r * 4 + 36, r * 4 + 36, 10, 2);
      text('PLUS END', 32, 140, 11, 1); text('MINUS END', 238, 316, 12, 1, { align: 'right' });
    }
    mwFlash(t, T.magnet, 7);
  },
};

PXKIT.scenes.flip = {
  prep(sc) { Object.assign(sc.T, { flip: cue('flip'), forth: cue('forth'), bil: cue('billions'), sec: cue('second') }); },
  sfx(sc, S) { const T = sc.T; S('whoosh', T.flip, { gain: -11 }); S('whooshDown', T.forth, { gain: -11 }); S('type', T.bil - 0.1, { dur: T.end - T.bil + 0.1, gain: -13 }); S('riser', T.bil - 0.4, { dur: 0.5, gain: -14 }); S('stamp', T.sec, { gain: -10 }); },
  review: (sc) => [sc.T.flip + 0.3, sc.T.forth + 0.3, sc.T.bil + 0.5],
  draw(sc, t) {
    const T = sc.T;
    // flip rate: one per 0.5 s at first, then every animation step once it hits billions
    const fast = t >= T.bil - 0.05, n = fast ? Math.floor(t * STEP) : Math.floor(Math.max(0, t - T.flip) * 2.4), up = n % 2 === 0;
    mwStripes(1, 0);
    const col = up ? 11 : 12;
    for (let i = 0; i < 5; i++) {               // field arrows, up or down
      const x = 30 + i * 52;
      rect(x - 2, 130, 5, 220, col);
      if (up) { for (let j = 0; j < 8; j++) rect(x - j, 130 + j, 2 * j + 1, 1, col); } else { for (let j = 0; j < 8; j++) rect(x - j, 349 - j, 2 * j + 1, 1, col); }
    }
    const ang = (up ? -1 : 1) * Math.PI / 2 + (fast ? 0 : 0);
    mwMol(LW / 2, 240, 30, ang, { signs: 3 });
    mwBox(16, 20, 238, 74, 0, 7);
    text('FLIPS PER SECOND', LW / 2, 30, 7, 1, { align: 'center' });
    if (!fast) text(String(Math.min(n, 99)).padStart(2, '0'), LW / 2, 50, 10, 4, { align: 'center', shadow: 2 });
    else {
      const digits = Array.from({ length: 10 }, (_, i) => Math.floor(hash(i + Math.floor(t * STEP) * 1.7) * 10)).join('');
      if (t < T.sec - 0.05) text(digits, LW / 2, 50, 10, 3, { align: 'center', shadow: 2 });
      else rainbow('BILLIONS!', LW / 2, 48, 4, t);
    }
    if (t >= T.flip - 0.05 && !fast) mwBanner(up ? 'FLIP!' : 'FLOP!', 372, up ? 11 : 12, 3, 0, up ? 11 : 12);
    if (fast) { if (blink(t, 6)) frame(0, 0, LW, LH, 10, 3); mwBanner('TOO FAST TO SEE', 372, 10, 2, 0, 10); }
  },
};

const MW_GRID = Array.from({ length: 16 }, (_, i) => ({ x: 48 + (i % 4) * 58, y: 136 + Math.floor(i / 4) * 62, ph: hash(i * 2.9) * TAU }));
PXKIT.scenes.spin = {
  prep(sc) { Object.assign(sc.T, { s1: cue('spins'), s2: cue('spins#2'), s3: cue('spins#3') }); },
  sfx(sc, S) { const T = sc.T; S('whoosh', T.s1, { gain: -12 }); S('whoosh', T.s2, { gain: -11 }); S('whoosh', T.s3, { gain: -10 }); S('riser', T.s2, { dur: T.end - T.s2, gain: -15 }); },
  review: (sc) => [sc.T.s1 + 0.3, sc.T.s2 + 0.3, sc.T.s3 + 0.4],
  draw(sc, t) {
    const T = sc.T, lvl = t >= T.s3 - 0.05 ? 3 : t >= T.s2 - 0.05 ? 2 : 1;
    mwStripes(1, 0);
    const sp = [0, 5, 9, 14][lvl];
    MW_GRID.forEach((m, i) => {
      const a = m.ph + pstep(t) * sp * (i % 2 ? 1 : -1);
      if (lvl >= 2) for (let k = 0; k < 8; k++) { const aa = a - (i % 2 ? 1 : -1) * k * 0.25; px(m.x + Math.cos(aa) * 22, m.y + Math.sin(aa) * 22, 6); }
      mwMol(m.x, m.y, 10, a);
    });
    const cols = [0, 11, 10, 8];
    mwBanner('SPIN' + (lvl > 1 ? ' X' + lvl : '!'), 40, cols[lvl], 3, 0, cols[lvl]);
    mwFlash(t, T.s3, 7);
  },
};

const MW_JOS = Array.from({ length: 14 }, (_, i) => ({ x: 40 + (i % 4) * 54 + (Math.floor(i / 4) % 2) * 26, y: 140 + Math.floor(i / 4) * 62, ph: hash(i * 4.1) * TAU }));
PXKIT.scenes.heat = {
  prep(sc) { Object.assign(sc.T, { rubs: cue('rubs'), heat: cue('heat') }); },
  sfx(sc, S) { const T = sc.T; S('type', T.rubs - 0.1, { dur: T.heat - T.rubs + 0.1, gain: -12 }); S('boom', T.heat, { gain: -10 }); S('riser', T.rubs, { dur: T.heat - T.rubs, gain: -15 }); },
  review: (sc) => [sc.T.at + 0.4, sc.T.rubs + 0.4, sc.T.heat + 0.4],
  draw(sc, t, lt) {
    const T = sc.T, hot = t >= T.heat - 0.05, k = clamp((t - T.at) / (T.heat - T.at + 0.4));
    rect(0, 0, LW, LH, hot ? 2 : 1); for (let y = 0; y < LH; y += 8) if ((y / 8) % 2) rect(0, y, LW, 4, hot ? 8 : 0);
    MW_JOS.forEach((m, i) => {
      const j = 2 + 4 * k, x = m.x + Math.round(Math.sin(pstep(t) * 17 + m.ph) * j), y = m.y + Math.round(Math.cos(pstep(t) * 13 + m.ph) * j);
      mwMol(x, y, 10, m.ph + pstep(t) * 14 * (i % 2 ? 1 : -1), { hot });
      if (t >= T.rubs - 0.05 && (Math.floor(t * STEP) + i) % 4 === 0) { const sx = x + 22, sy = y + 4; rect(sx - 3, sy, 7, 1, 10); rect(sx, sy - 3, 1, 7, 10); }
    });
    mwTherm(238, 120, 210, 0.15 + 0.85 * k);
    if (t >= T.rubs - 0.05 && !hot) mwBanner('RUB RUB RUB', 40, 9, 3, 0, 9);
    if (hot) { rainbow('HEAT!', LW / 2 - 14, 36, 5, t); mwSteam(70, 120, t, 4, 40); mwSteam(170, 120, t, 4, 40); }
    else if (t < T.rubs - 0.05) mwBanner('BUMP! BUMP!', 40, 7, 3);
    mwFlash(t, T.heat, 8);
  },
};

PXKIT.scenes.door = {
  prep(sc) { Object.assign(sc.T, { holes: cue('holes'), small: cue('too small'), out: cue('get out') }); },
  sfx(sc, S) { const T = sc.T; S('pin', T.holes, { gain: -11 }); S('buzz', T.small, { gain: -10 }); S('slap', T.out, { gain: -11 }); S('whooshDown', T.out + 0.2, { gain: -12 }); },
  review: (sc) => [sc.T.holes + 0.3, sc.T.small + 0.3, sc.T.out + 0.3],
  draw(sc, t, lt) {
    const T = sc.T, block = t >= T.small - 0.05;
    mwStripes(1, 0);
    // the door: a mesh of tiny holes, seen side-on as a wall in the middle
    const dx = 150;
    rect(dx, 110, 14, 260, 6); frame(dx, 110, 14, 260, 0, 1);
    for (let y = 114; y < 366; y += 6) rect(dx + 2, y, 10, 2, 0);
    // inside (left): the big microwave bouncing back
    const wl = 70, ph = pstep(t) * 10;
    const head = Math.min(dx - 2, 10 + ((lt * 160) % 260));
    if (!block) mwWave(6, head, 240, 34, wl, ph, 10, 3);
    else { mwWave(6, dx - 2, 240, 34, wl, ph, 10, 3); if (blink(t, 4)) { rect(dx - 10, 196, 6, 88, 8); } }
    // light (small waves) passes through to the right: that's why you can see your food
    for (let i = 0; i < 3; i++) mwWave(dx + 16, 260, 150 + i * 6, 1, 6, ph * 2 + i, 7, 1);
    text('LIGHT', dx + 60, 166, 7, 1, { align: 'center' }); text('GETS OUT', dx + 60, 176, 7, 1, { align: 'center' });
    rect(6, 300, 70, 1, 10); text('MICROWAVE', 6, 306, 10, 1); text('12 CM WAVE', 6, 316, 10, 1);
    text('INSIDE', 70, 100, 13, 1, { align: 'center' }); text('YOUR KITCHEN', 212, 100, 13, 1, { align: 'center' });
    mwBanner('THE DOOR HOLES?', 40, 7, 2);
    if (block) { mwBox(166, 220, 98, 44, 8, 7); text('BLOCKED!', 215, 228, 7, 2, { align: 'center' }); text('WAVE TOO BIG', 215, 248, 10, 1, { align: 'center' }); mwBanner('TOO SMALL!', 382, 8, 3, 0, 8); }
    mwFlash(t, T.small, 8);
  },
};

PXKIT.scenes.end = {
  prep(sc) {
    const T = Object.assign(sc.T, { cook: cue('cook#2'), shake: cue('shakes#2') });
    T.t0 = 0;      // display reads 0:30 -> the same numbers as the hook's first frame when the video loops
  },
  sfx(sc, S) { const T = sc.T; S('whoosh', T.at + 0.05, { gain: -12 }); S('marker', T.at, { dur: DURATION - T.at, gain: -17 }); S('buzz', T.cook, { gain: -11 }); S('stamp', T.shake, { gain: -10 }); },
  review: (sc) => [sc.T.at + 0.4, sc.T.shake + 0.3, DURATION - 0.2],
  draw(sc, t) {
    const T = sc.T;
    mwOvenScene(t, { shake: T.shake, t0: DURATION });
    text("THAT'S WHY", LW / 2, 22, 7, 3, { align: 'center', shadow: 2 });
    if (t >= T.shake - 0.05) rainbow('IT SHAKES IT!', LW / 2, 68, 3, t);
    else { text("IT DOESN'T COOK", LW / 2, 64, 6, 2, { align: 'center' }); if (t >= T.cook - 0.05) { line(40, 70, 230, 74, 8); line(40, 71, 230, 75, 8); } }
    mwFlash(t, T.shake, 7);
  },
};
