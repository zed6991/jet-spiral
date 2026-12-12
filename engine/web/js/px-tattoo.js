// "Your Tattoo Is Being Eaten Right Now" (shorts/tattoo-pixel): why tattoos stay, as an 8-bit arcade game.
// Cleaner cells (macrophages) are yellow chompers, ink is black pellets that get angry "bad guy" faces.
// hook (arm + LIVE magnifier of chompers) -> needle (STABS counter) -> layers (top layer flakes off, ink zone)
// -> invader (BAD GUY DETECTED) -> eat (chompers clear rows of ink, score) -> toobig (ERROR: TOO BIG TO CHEW, hold it)
// -> recycle (cell dies, spits ink, new cell gobbles it, again x3) -> end (high score FOREVER, back to the hook)
'use strict';

// ---------------------------------------------------------------- props

// chomper: a Pac-style cleaner cell; dir = facing angle, open = mouth half-angle (0 = closed)
function ttPac(cx, cy, r, dir, open, o = {}) {
  cx = Math.round(cx); cy = Math.round(cy);
  const col = o.col ?? 10, edge = o.edge ?? 9;
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const d2 = x * x + y * y; if (d2 > r * r + r * 0.8) continue;
    let a = Math.atan2(y, x) - dir; a = Math.atan2(Math.sin(a), Math.cos(a));
    if (Math.abs(a) < open) continue;
    px(cx + x, cy + y, d2 > (r - 1.6) * (r - 1.6) ? edge : col);
  }
  if (o.belly) ttInk(cx - Math.round(Math.cos(dir) * r * 0.25), cy + Math.round(r * 0.15), Math.max(3, Math.round(r * 0.32)), false, 0);
  const ea = Math.cos(dir) >= 0 ? dir - 1.25 : dir + 1.25, ex = cx + Math.round(Math.cos(ea) * r * 0.5), ey = cy + Math.round(Math.sin(ea) * r * 0.5), es = Math.max(1, Math.round(r / 9));
  if (o.dead) { const k = es + 1; line(ex - k, ey - k, ex + k, ey + k, 0); line(ex - k, ey + k, ex + k, ey - k, 0); }
  else { rect(ex - es, ey - es, es * 2 + 1, es * 2 + 1, 7); rect(ex + Math.round(Math.cos(dir) * es * 0.6), ey - Math.round(es / 2), Math.max(1, es), Math.max(1, es), 0); }
  if (o.sweat) { const sx = cx + r - 2, sy = cy - r + 2 + (pstep(o.sweat) * 30) % 10; rect(sx, sy, 2, 3, 12); px(sx, sy - 1, 12); }
}
// ink pellet; angry = villain face
function ttInk(x, y, s, angry, t) {
  x = Math.round(x); y = Math.round(y);
  disc(x, y, s, 0); if (s >= 3) { px(x - Math.round(s / 2), y - Math.round(s / 2), 6); px(x - Math.round(s / 2) + 1, y - Math.round(s / 2), 5); }
  if (angry && s >= 5) {
    const e = Math.max(1, Math.round(s / 4));
    rect(x - 2 * e - 1, y - e, e + 1, e + 1, 7); rect(x + e, y - e, e + 1, e + 1, 7);
    line(x - 3 * e, y - 3 * e, x - e, y - 2 * e, 8); line(x + 3 * e, y - 3 * e, x + e, y - 2 * e, 8);
    rect(x - e, y + 2 * e - (blink(t, 3) ? 1 : 0), 2 * e + 1, 1, 8);
  }
}
function ttHeart(cx, cy, w, fill = 8, edge = 0) {  // pixel heart, w wide
  const h = Math.round(w * 0.9), inside = (i, j) => { const X = (i - w / 2) / (w / 2) * 1.2, Y = -((j - h * 0.42) / (h / 2)) * 1.25; return Math.pow(X * X + Y * Y - 1, 3) - X * X * Y * Y * Y <= 0; };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (!inside(i, j)) continue;
    const e = !inside(i - 1, j) || !inside(i + 1, j) || !inside(i, j - 1) || !inside(i, j + 1) || !inside(i - 2, j) || !inside(i, j + 2);
    px(cx - w / 2 + i, cy - h / 2 + j, e ? edge : fill);
  }
  rect(cx - w * 0.28, cy - h * 0.3, 3, 2, 7); rect(cx - w * 0.32, cy - h * 0.22, 2, 3, 7);
}
function ttStar(x, y, col = 0) { rect(x - 1, y - 3, 3, 7, col); rect(x - 3, y - 1, 7, 3, col); }
function ttBox(x, y, w, h, fill = 0, edge = 7) { rect(x, y, w, h, fill); frame(x, y, w, h, edge, 2); }
function ttBanner(str, y, col, s = 2, bg = 0, edge = 7) { const w = textW(str, s) + 16; ttBox(LW / 2 - w / 2, y - 6, w, 7 * s + 12, bg, edge); text(str, LW / 2, y, col, s, { align: 'center' }); }
function ttFlash(t, at, col = 7) { if (t >= at && t < at + 0.1) rect(0, 0, LW, LH, col); }
function ttBurst(cx, cy, t, at, n = 30, cols = [10, 9, 7, 6]) {
  const lt = t - at; if (lt < 0 || lt > 0.8) return;
  for (let i = 0; i < n; i++) {
    const a = hash(i * 3.1 + at) * TAU, sp = 30 + hash(i * 5.7 + at) * 80, k = pstep(lt);
    const s = Math.max(1, Math.round(4 - k * 5)); rect(cx + Math.cos(a) * sp * k, cy + Math.sin(a) * sp * k, s, s, cols[i % cols.length]);
  }
}
function ttPlus(x, y, t, at, str = '+100', col = 10) { const lt = t - at; if (lt < 0 || lt > 0.5) return; text(str, x, y - Math.round(pstep(lt) * 30), col, 1, { align: 'center', shadow: 0 }); }

// the arm with the MOM tattoo, y0 = top edge
function ttArm(y0, t, inkFade = 1) {
  rect(0, y0 - 2, LW, 2, 0); rect(0, y0, LW, 100, 15); rect(0, y0 + 2, LW, 3, 7);
  for (let y = y0 + 78; y < y0 + 100; y++) for (let x = (y % 2); x < LW; x += 2) px(x, y, 14);
  rect(0, y0 + 100, LW, 2, 0);
  for (let i = 0; i < 60; i++) px(hash(i * 3.3) * LW, y0 + 8 + hash(i * 7.7) * 70, 14);
  for (let i = 0; i < 14; i++) { const x = hash(i * 9.1) * LW, y = y0 + 6 + hash(i * 4.2) * 60; line(x, y, x + 3, y - 3, 4); }
  if (inkFade <= 0) return;
  const cx = LW / 2, cy = y0 + 50;
  ttHeart(cx, cy + 4, 78);
  const by = cy - 16;
  ttBox(cx - 50, by, 100, 18, 7, 0);
  rect(cx - 62, by + 2, 12, 14, 6); frame(cx - 62, by + 2, 12, 14, 0); rect(cx + 50, by + 2, 12, 14, 6); frame(cx + 50, by + 2, 12, 14, 0);
  text('MOM', cx, by + 4, 0, 2, { align: 'center' });
  ttStar(cx - 82, cy - 26); ttStar(cx + 84, cy - 22); ttStar(cx, cy - 40);
}

// inside the skin: purple tissue, collagen strands, drifting specks
function ttTissue(t, x0 = 0, y0 = 0, w = LW, h = LH) {
  rect(x0, y0, w, h, 2);
  for (let k = 0; k < 7; k++) {
    const yy = y0 + 20 + k * (h / 7), ph = k * 1.7;
    for (let x = x0; x < x0 + w; x += 2) { const y = yy + Math.round(Math.sin(x / 19 + ph + pstep(t) * 0.6) * 6); rect(x, y, 2, 2, 14); rect(x, y + 2, 2, 1, 13); }
  }
  for (let i = 0; i < 24; i++) px(x0 + ((hash(i * 3) * w + pstep(t) * 8) % w), y0 + hash(i * 7) * h, 15);
}

// skin cross-section with layers; returns the layer y positions
const SK = { top: 150, derm: 172, fat: 318, bot: 404 };
function ttSkin(t, o = {}) {
  rect(0, 0, LW, LH, 1);
  for (let i = 0; i < 10; i++) { const x = 8 + i * 27 + hash(i) * 8; line(x, SK.top, x + 4, SK.top - 18 - hash(i * 3) * 14, 4); }
  rect(0, SK.top, LW, SK.derm - SK.top, 15);
  if (!o.noTopCells) for (let y = SK.top + 3; y < SK.derm - 2; y += 5) for (let x = (y % 10); x < LW; x += 10) rect(x, y, 7, 1, 14);
  rect(0, SK.top, LW, 2, 4);
  for (let x = 0; x < LW; x++) { const y = SK.derm + Math.round(Math.sin(x / 7) * 3); rect(x, y, 1, SK.fat - y, 14); px(x, y, 2); }
  for (let i = 0; i < 40; i++) { const x = hash(i * 5.1) * LW, y = SK.derm + 20 + hash(i * 2.7) * 110; rect(x, y, 6, 1, 15); }
  for (let i = 0; i < 12; i++) rect(hash(i * 8.3) * LW, SK.derm + 30 + hash(i * 6.1) * 100, 3, 2, 8);
  for (let x = 0; x < LW; x++) px(x, 268 + Math.round(Math.sin(x / 23) * 4), 8);
  for (let x = 0; x < LW; x++) px(x, 276 + Math.round(Math.sin(x / 29 + 2) * 4), 2);
  rect(0, SK.fat, LW, SK.bot - SK.fat, 10);
  for (let i = 0; i < 26; i++) { const cx = 8 + (i % 9) * 32 + (Math.floor(i / 9) % 2) * 16, cy = SK.fat + 14 + Math.floor(i / 9) * 26; disc(cx, cy, 12, 9); disc(cx, cy, 10, 10); px(cx - 4, cy - 4, 7); }
  rect(0, SK.bot, LW, LH - SK.bot, 0);
}
const INK_DEEP = Array.from({ length: 90 }, (_, i) => ({ x: 20 + hash(i * 3.7) * 230, y: SK.derm + 16 + hash(i * 5.3) * 34, s: hash(i * 9.1) < 0.3 ? 2 : 1 }));
const INK_TOP = Array.from({ length: 30 }, (_, i) => ({ x: 20 + hash(i * 6.7) * 230, y: SK.top + 5 + hash(i * 2.9) * 14, k: hash(i * 4.4) }));

// ---------------------------------------------------------------- scenes

// shared by the hook and the ending: arm + a live magnifier of chompers eating ink
function ttArmScene(t, T) {
  rect(0, 0, LW, LH, 1); for (let y = 0; y < LH; y += 8) if ((y / 8) % 2) rect(0, y, LW, 4, 0);
  ttArm(86, t);
  const open = t >= T.zoom ? ease.out(clamp((t - T.zoom) / 0.25)) : 0;
  if (open > 0) {
    const cx = LW / 2, cy = 300, r = Math.round(80 * open);
    line(LW / 2 - 30, 160, cx - r * 0.7, cy - r * 0.7, 7); line(LW / 2 + 30, 160, cx + r * 0.7, cy - r * 0.7, 7);
    frame(LW / 2 - 30, 122, 60, 40, 7);
    const l = PX.l; l.save(); l.beginPath(); l.arc(cx, cy, r, 0, TAU); l.clip();
    ttTissue(t, cx - 90, cy - 90, 180, 180);
    const ph = T.phase ?? T.zoom, a = ph + (((t - ph) % 2.0) + 2.0) % 2.0;  // chomp loop repeats every 2 s (seamless replay)
    for (let i = 0; i < 7; i++) { const ix = cx - 60 + i * 20, eatT = ph + 0.25 + i * 0.16; if (a < eatT) ttInk(ix, cy + 10, 4, false, t); else ttPlus(ix, cy, a, eatT, '+1', 10); }
    const pk = clamp((a - ph - 0.1) / 1.4), pxx = lerp(cx - 100, cx + 110, pk);
    ttPac(pxx, cy + 10, 16, 0, 0.1 + 0.6 * Math.abs(Math.sin(pstep(t) * 9)));
    for (let i = 0; i < 3; i++) ttInk(cx - 40 + i * 40, cy - 40, 5, false, t);
    ttPac(lerp(cx + 110, cx - 120, clamp((a - ph - 0.5) / 1.6)), cy - 40, 11, Math.PI, 0.1 + 0.6 * Math.abs(Math.sin(pstep(t) * 9 + 1)));
    l.restore();
    for (let a = 0; a < 64; a++) { const ang = (a / 64) * TAU; rect(cx + Math.cos(ang) * r - 1, cy + Math.sin(ang) * r - 1, 3, 3, 7); }
    if (t >= T.now && blink(t, 2)) { disc(cx - 58, cy - 66, 4, 8); text('LIVE', cx - 50, cy - 69, 8, 1, { shadow: 0 }); }
  }
}

PXKIT.scenes.hook = {
  prep(sc) { Object.assign(sc.T, { zoom: -0.3, eaten: cue('eaten'), now: cue('right now') }); },  // magnifier already open on frame 0
  sfx(sc, S) { const T = sc.T; S('type', 0.05, { dur: 1.8, gain: -15 }); S('stamp', T.eaten, { gain: -11 }); S('pin', T.now, { gain: -11 }); },
  review: (sc) => [0.05, sc.T.eaten + 0.3, sc.T.now + 0.3],
  draw(sc, t) {
    const T = sc.T;
    ttArmScene(t, T);
    text('YOUR TATTOO', LW / 2, 18, 7, 3, { align: 'center', shadow: 2 });
    if (t >= T.eaten - 0.05) rainbow('IS BEING EATEN!', LW / 2, 50, 2, t); else text('IS...', LW / 2, 50, 6, 2, { align: 'center' });
  },
};

PXKIT.scenes.needle = {
  prep(sc) { Object.assign(sc.T, { stabs: cue('stabs'), deep: cue('deep'), skin: cue('skin') }); },
  sfx(sc, S) { const T = sc.T; S('marker', T.stabs - 0.1, { dur: sc.T.end - T.stabs + 0.1, gain: -15 }); S('stamp', T.deep, { gain: -11 }); },
  review: (sc) => [sc.T.stabs + 0.5, sc.T.deep + 0.4],
  draw(sc, t, lt) {
    const T = sc.T;
    ttSkin(t);
    const k = clamp((t - T.stabs) / (T.end - T.stabs)), nx = Math.round(lerp(40, 230, k));
    for (const d of INK_DEEP) if (d.x < nx) rect(d.x, d.y, 2 + d.s, 2 + d.s, 0);
    for (const d of INK_TOP) if (d.x < nx) rect(d.x, d.y, 2, 2, 0);
    // tattoo machine
    const down = t >= T.stabs && Math.floor(t * STEP) % 2 === 0, tip = down ? SK.derm + 28 : SK.top - 14;
    rect(nx - 1, tip - 26, 3, 26, 7); rect(nx - 1, tip - 4, 3, 4, 0);
    rect(nx - 4, tip - 40, 9, 14, 6); rect(nx - 4, tip - 40, 2, 14, 7);
    rect(nx - 13, tip - 92, 27, 52, 6); rect(nx - 13, tip - 92, 6, 52, 7); rect(nx + 8, tip - 92, 6, 52, 5); rect(nx - 14, tip - 68, 29, 12, 0); frame(nx - 13, tip - 92, 27, 52, 0);
    rect(nx + 14, tip - 84, 18, 4, 5); rect(nx + 30, tip - 84, 4, 30, 5);
    if (down) { rect(nx - 4, SK.top - 3, 9, 2, 8); }
    // UI
    ttBox(20, 6, 230, 56, 0, 10);
    text('STABS', 34, 14, 7, 2);
    const n = t < T.stabs ? 0 : Math.floor((t - T.stabs) * 100);
    text(String(n).padStart(4, '0'), 236, 22, 10, 4, { align: 'right', shadow: 2 });
    text('100/SEC', 34, 40, 9, 1);
    if (t >= T.deep - 0.05) { ttBanner('DEEP!', 360, 8, 3, 0, 8); }
  },
};

PXKIT.scenes.layers = {
  prep(sc) { Object.assign(sc.T, { top: cue('top layer'), falls: cue('falls off'), weeks: cue('weeks'), deeper: cue('Deeper') }); },
  sfx(sc, S) { const T = sc.T; S('pin', T.top, { gain: -11 }); S('whoosh', T.falls, { gain: -10 }); S('riser', T.falls + 0.1, { dur: 0.8, gain: -16 }); S('stamp', T.deeper, { gain: -11 }); },
  review: (sc) => [sc.T.top + 0.4, sc.T.falls + 0.5, sc.T.deeper + 0.4],
  draw(sc, t) {
    const T = sc.T, fl = t >= T.falls ? clamp((t - T.falls) / 1.0) : 0;
    ttSkin(t, { noTopCells: fl > 0 });
    for (const d of INK_DEEP) rect(d.x, d.y, 2 + d.s, 2 + d.s, 0);
    // the top layer peels away in flakes, ink and all
    if (fl > 0) {
      rect(0, SK.top, LW, SK.derm - SK.top, 15);
      for (let i = 0; i < 36; i++) {
        const fx = (i % 12) * 23, fy = SK.top + Math.floor(i / 12) * 7, kk = clamp(fl * 1.5 - hash(i * 3.3) * 0.5);
        const y = fy - pstep(kk) * (160 + hash(i) * 120), x = fx + Math.sin(i + kk * 6) * 12 * kk;
        if (kk < 1) { rect(x, y, 20, 6, 15); rect(x, y + 5, 20, 1, 14); if (hash(i * 7) < 0.4) rect(x + 8, y + 2, 3, 2, 0); }
      }
    } else for (const d of INK_TOP) rect(d.x, d.y, 2, 2, 0);
    if (t >= T.top - 0.05 && t < T.falls) { if (blink(t, 4)) frame(0, SK.top - 1, LW, SK.derm - SK.top + 3, 10, 2); ttBanner('TOP LAYER', 60, 10, 3); }
    if (fl > 0 && t < T.deeper) { rainbow('BYE BYE!', LW / 2, 40, 4, t); if (t >= T.weeks - 0.1) ttBanner('NEW SKIN EVERY FEW WEEKS', 90, 7, 1); }
    if (t >= T.deeper - 0.05) {
      ttBanner('DEEPER = INK ZONE', 60, 11, 2, 0, 11);
      if (blink(t, 3)) frame(10, SK.derm + 10, 250, 48, 11, 2);
      line(LW / 2, 82, LW / 2, SK.derm + 6, 11); rect(LW / 2 - 3, SK.derm, 7, 3, 11);
    }
  },
};

const INV = Array.from({ length: 14 }, (_, i) => ({ x: 30 + (i % 4) * 70 + (Math.floor(i / 4) % 2) * 30, y: 130 + Math.floor(i / 4) * 66, s: 8 + Math.round(hash(i * 2.2) * 5) }));
PXKIT.scenes.invader = {
  prep(sc) { Object.assign(sc.T, { body: cue('your body'), bad: cue('bad guy') }); },
  sfx(sc, S) { const T = sc.T; S('whooshDown', T.at + 0.05, { gain: -11 }); S('buzz', T.bad, { gain: -10 }); S('buzz', T.bad + 0.45, { gain: -14 }); },
  review: (sc) => [sc.T.at + 0.5, sc.T.bad + 0.3],
  draw(sc, t, lt) {
    const T = sc.T, angry = t >= T.bad - 0.05;
    ttTissue(t);
    const z = ease.out(clamp(lt / 0.6));
    INV.forEach((d, i) => ttInk(LW / 2 + (d.x - LW / 2) * z, 240 + (d.y - 240) * z + Math.round(Math.sin(pstep(t) * 3 + i) * 2), Math.round(d.s * (0.4 + 0.6 * z)), angry, t + i * 0.1));
    if (!angry) { ttBanner('ZOOM X1000', 40, 12, 2); text('DOWN IN THE INK ZONE', LW / 2, 70, 7, 1, { align: 'center' }); }
    else {
      if (blink(t, 4)) { frame(0, 0, LW, LH, 8, 4); }
      ttBox(14, 30, 242, 62, 8, 7); text('! WARNING !', LW / 2, 40, 7, 2, { align: 'center' }); text('BAD GUY DETECTED', LW / 2, 64, 10, 2, { align: 'center' });
    }
    ttFlash(t, T.bad, 8);
  },
};

const ROW1 = Array.from({ length: 9 }, (_, i) => 24 + i * 28), ROW2 = Array.from({ length: 9 }, (_, i) => 246 - i * 28);
PXKIT.scenes.eat = {
  prep(sc) { Object.assign(sc.T, { tiny: cue('tiny'), gobble: cue('gobble') }); },
  sfx(sc, S) { const T = sc.T; S('zip', T.at + 0.1, { gain: -12 }); S('type', T.gobble - 0.1, { dur: T.end - T.gobble + 0.1, gain: -12 }); S('pin', T.tiny + 0.3, { gain: -12 }); },
  review: (sc) => [sc.T.tiny + 0.3, sc.T.gobble + 0.6],
  draw(sc, t, lt) {
    const T = sc.T;
    ttTissue(t);
    const span = Math.max(0.8, T.end - T.gobble + 0.2), k1 = clamp((t - T.gobble + 0.3) / span), k2 = clamp((t - T.gobble) / span);
    const p1 = lerp(-30, 300, k1), p2 = lerp(300, -30, k2);
    let eaten = 0;
    ROW1.forEach((x) => { if (x > p1) ttInk(x, 190, 6, true, t + x); else { eaten++; ttPlus(x, 176, t, T.gobble - 0.3 + span * (x + 30) / 330); } });
    ROW2.forEach((x) => { if (x < p2) ttInk(x, 300, 6, true, t + x); else { eaten++; ttPlus(x, 286, t, T.gobble + span * (300 - x) / 330); } });
    const chomp = 0.08 + 0.62 * Math.abs(Math.sin(pstep(t) * 10));
    const intro = t < T.gobble - 0.3;
    if (intro) { ttPac(lerp(-30, 60, ease.out(clamp((t - T.at) / 0.4))), 190, 22, 0, chomp); }
    else ttPac(p1, 190, 22, 0, chomp);
    ttPac(p2, 300, 22, Math.PI, chomp);
    ttBox(14, 20, 242, 40, 0, 7); text('SCORE', 26, 33, 7, 2); text(String(eaten * 100).padStart(5, '0'), 244, 33, 10, 2, { align: 'right' });
    if (t >= T.tiny - 0.05 && t < T.gobble + 0.4) { ttBanner('CLEANER CELL', 90, 10, 2); line(70, 106, 64, 168, 10); }
    if (t >= T.gobble - 0.05) rainbow('GOBBLE!', LW / 2, 360, 3, t);
  },
};

PXKIT.scenes.toobig = {
  prep(sc) { Object.assign(sc.T, { big: cue('too big'), chew: cue('chew'), hold: cue('hold') }); },
  sfx(sc, S) { const T = sc.T; S('type', T.at, { dur: T.big - T.at + 0.2, gain: -14 }); S('buzz', T.big, { gain: -9 }); S('stamp', T.chew + 0.1, { gain: -13 }); S('pin', T.hold, { gain: -10 }); },
  review: (sc) => [sc.T.at + 0.4, sc.T.big + 0.4, sc.T.hold + 0.4],
  draw(sc, t, lt) {
    const T = sc.T, err = t >= T.big - 0.05, held = t >= T.hold - 0.1;
    ttTissue(t);
    const shake = err && !held ? (Math.floor(t * STEP) % 2 ? 3 : -3) : 0, cx = LW / 2 + shake, cy = 240;
    const open = held ? 0 : err ? 0.05 : 0.08 + 0.55 * Math.abs(Math.sin(pstep(t) * 8));
    ttPac(cx, cy, 64, 0, open, { sweat: err ? t : 0 });
    ttInk(cx - 12, cy + 12, 22, !held, t);
    if (!err) { text('CHOMP', 60, 110, 10, 3, { shadow: 0 }); if (blink(t, 4)) text('CHOMP', 210, 136, 9, 2, { align: 'right', shadow: 0 }); }
    if (err && !held) { ttBox(20, 40, 230, 66, 8, 7); text('ERROR!', LW / 2, 50, 7, 3, { align: 'center' }); text('TOO BIG TO CHEW', LW / 2, 80, 10, 2, { align: 'center' }); }
    if (held) { ttBanner('...JUST HOLD IT', 60, 7, 2, 1, 7); text('HOLDING: 1 INK', LW / 2, 340, 10, 2, { align: 'center' }); }
    ttFlash(t, T.big, 8);
  },
};

PXKIT.scenes.recycle = {
  prep(sc) {
    const T = sc.T;
    Object.assign(T, { dies: cue('dies'), spits: cue('spits'), newone: cue('A new one'), gob: cue('gobbles'), a1: cue('Again'), a2: cue('again#2'), a3: cue('again#3') });
    // generations of cleaner cells: each arrives, eats the ink, dies, pops
    T.gens = [{ arrive: -1, eat: -1, die: T.dies - 0.05, pop: T.spits }, { arrive: T.newone - 0.25, eat: T.gob + 0.1, die: T.a1 - 0.1, pop: T.a1 + 0.15 },
      { arrive: T.a1 + 0.12, eat: T.a1 + 0.42, die: T.a2 - 0.1, pop: T.a2 + 0.12 }, { arrive: T.a2 + 0.1, eat: T.a2 + 0.4, die: T.a3 - 0.1, pop: T.a3 + 0.12 },
      { arrive: T.a3 + 0.1, eat: T.a3 + 0.4, die: 1e9, pop: 1e9 }];
  },
  sfx(sc, S) {
    const T = sc.T;
    S('whooshDown', T.dies, { gain: -11 });
    T.gens.forEach((g, i) => { if (g.pop < 1e8) { S('boom', g.pop, { gain: i ? -12 : -9 }); S('pin', g.pop + 0.05, { gain: -12 }); } if (i) { S('whoosh', g.arrive, { gain: -14 }); S('zip', g.eat, { gain: -9 }); } });
  },
  review: (sc) => [sc.T.dies + 0.4, sc.T.spits + 0.3, sc.T.gob + 0.3, sc.T.a2 + 0.3, sc.T.a3 + 0.5],
  draw(sc, t) {
    const T = sc.T, cx = LW / 2, cy = 236;
    ttTissue(t);
    const gi = T.gens.reduce((a, g, i) => (t >= g.arrive ? i : a), 0), g = T.gens[gi], prev = T.gens[gi - 1];
    // the previous cell's pop (still bursting while the next one comes in)
    if (prev) ttBurst(cx, cy, t, prev.pop, 36, [6, 5, 7, 10]);
    ttBurst(cx, cy, t, g.pop, 36, [6, 5, 7, 10]);
    const inside = t >= g.eat && t < g.pop, free = !inside;
    if (free) { const bob = Math.round(Math.sin(pstep(t) * 6) * 3); ttInk(cx, cy + bob, 14, true, t); }
    if (t < g.pop) {
      const from = gi % 2 ? LW + 70 : -70, dir = gi % 2 ? Math.PI : 0;
      const x = t < g.eat ? lerp(from, cx + (gi % 2 ? 40 : -40), ease.out(clamp((t - g.arrive) / Math.max(0.15, g.eat - g.arrive)))) : cx;
      const dying = t >= g.die, chomp = t < g.eat ? 0.1 + 0.6 * Math.abs(Math.sin(pstep(t) * 10)) : 0;
      ttPac(x, cy, 48, dir, dying ? 0 : chomp, { col: dying ? 6 : 10, edge: dying ? 5 : 9, dead: dying, belly: inside });
      if (inside && !dying) ttInk(x - (dir ? -10 : 10), cy + 8, 14, false, t);
      if (inside && dying) ttInk(x - (dir ? -10 : 10), cy + 8, 14, false, t);
    }
    // UI
    ttBox(14, 20, 242, 40, 0, 7); text('CELL', 26, 33, 7, 2); text('#' + (gi + 1), 244, 33, 10, 2, { align: 'right' });
    if (t >= T.dies - 0.05 && t < T.spits) { if (blink(t, 4)) ttBanner('CELL DIED', 90, 8, 3, 0, 8); }
    if (t >= T.spits && t < T.newone) rainbow('PTOO!', LW / 2, 90, 4, t);
    if (t >= T.newone - 0.05 && t < T.a1) ttBanner('NEW CELL!', 90, 10, 3, 0, 10);
    if (t >= T.a1 - 0.05) { const n = t >= T.a3 ? 3 : t >= T.a2 ? 2 : 1; ttBanner('AGAIN' + (n > 1 ? ' X' + n : ''), 90, n === 3 ? 8 : 10, 3, 0, n === 3 ? 8 : 10); }
    if (t >= T.a1) ttPlus(cx + 60, cy - 60, t, T.gens[2].eat, '1-UP', 11); if (t >= T.a2) ttPlus(cx - 60, cy - 60, t, T.gens[3].eat, '1-UP', 11); if (t >= T.a3) ttPlus(cx + 60, cy - 60, t, T.gens[4].eat, '1-UP', 11);
  },
};

PXKIT.scenes.end = {
  prep(sc) {
    const T = Object.assign(sc.T, { never: cue('never leaves'), zoom: cue('eaten#2') - 0.35, eaten: cue('eaten#2'), now: cue('right now#2') });
    T.phase = DURATION - 0.3 - 2 * Math.ceil((DURATION - 0.3 - T.zoom) / 2);  // last frame = the hook's first frame
  },
  sfx(sc, S) { const T = sc.T; S('pin', sc.T.at + 0.05, { gain: -12 }); S('stamp', T.never, { gain: -10 }); S('whoosh', T.zoom, { gain: -12 }); S('type', T.zoom + 0.2, { dur: 1.4, gain: -15 }); S('pin', T.now, { gain: -10 }); },
  review: (sc) => [sc.T.never + 0.4, sc.T.now + 0.3, DURATION - 0.2],
  draw(sc, t) {
    const T = sc.T;
    ttArmScene(t, T);
    if (t < T.zoom) {
      ttBox(30, 222, 210, 96, 0, 10); text('HIGH SCORE', LW / 2, 236, 7, 2, { align: 'center' });
      if (t >= T.never - 0.05) rainbow('FOREVER', LW / 2, 270, 4, t); else text('????', LW / 2, 270, 5, 4, { align: 'center' });
    }
    text("THAT'S WHY", LW / 2, 18, 7, 3, { align: 'center', shadow: 2 });
    if (t >= T.eaten - 0.05) rainbow('IT IS BEING EATEN!', LW / 2, 50, 2, t); else text('IT STAYS', LW / 2, 50, 10, 2, { align: 'center' });
  },
};
