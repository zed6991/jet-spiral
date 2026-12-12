// "Why a Broken QR Code Still Works" (shorts/qr-damage): QR codes as an 8-bit game.
// hook (a QR code gets a big bite taken out, still scans OK) -> squares (zoom on the grid) -> bits (1s and 0s)
// -> corners (code spins, the 3 finder boxes set it upright) -> trick (message vs BACKUP squares, clever math)
// -> rebuild (scratch covers part, ? bits refill one by one) -> end (same as the hook, for the loop)
'use strict';

const QN = 25, QS = 8;                      // 25x25 modules, 8 px each
const QX = Math.round((LW - QN * QS) / 2), QY = 100;
// the module grid: finder patterns in 3 corners, timing lines, seeded data elsewhere
const QGRID = (() => {
  const g = Array.from({ length: QN }, () => Array(QN).fill(0)), fixed = Array.from({ length: QN }, () => Array(QN).fill(false));
  const finder = (r0, c0) => { for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) { const rr = r0 + r, cc = c0 + c; if (rr < 0 || cc < 0 || rr >= QN || cc >= QN) continue; const ring = Math.max(Math.abs(r - 3), Math.abs(c - 3)); g[rr][cc] = r < 0 || c < 0 || r > 6 || c > 6 ? 0 : ring === 3 || ring <= 1 ? 1 : 0; fixed[rr][cc] = true; } };
  finder(0, 0); finder(0, QN - 7); finder(QN - 7, 0);
  for (let i = 8; i < QN - 8; i++) { g[6][i] = g[i][6] = i % 2 ? 0 : 1; fixed[6][i] = fixed[i][6] = true; }
  for (let r = 0; r < QN; r++) for (let c = 0; c < QN; c++) if (!fixed[r][c]) g[r][c] = hash(r * 31.7 + c * 7.3) < 0.48 ? 1 : 0;
  return { g, fixed };
})();
// the damaged patch (a rough bite on the right side), roughly a quarter of the code
const QBITE = (r, c) => { const dx = c - 19, dy = r - 14; return dx * dx * 0.8 + dy * dy < 46 + hash(r * 3 + c) * 10 && !QGRID.fixed[r][c]; };

function qrBox(x, y, w, h, fill = 0, edge = 7) { rect(x, y, w, h, fill); frame(x, y, w, h, edge, 2); }
function qrBanner(str, y, col, s = 2, bg = 0, edge = 7) { const w = textW(str, s) + 16; qrBox(LW / 2 - w / 2, y - 6, w, 7 * s + 12, bg, edge); text(str, LW / 2, y, col, s, { align: 'center' }); }
function qrFlash(t, at, col = 7) { if (t >= at && t < at + 0.1) rect(0, 0, LW, LH, col); }
function qrBg(a = 1, b = 0) { rect(0, 0, LW, LH, a); for (let y = 0; y < LH; y += 8) if ((y / 8) % 2) rect(0, y, LW, 4, b); }
// draw the code. o.col(r, c, on) -> palette index or null; o.bite = 0-1 damage shown; o.miss(r, c) -> true = show as '?'
function qrCode(o = {}) {
  const x0 = o.x ?? QX, y0 = o.y ?? QY, s = o.s ?? QS;
  rect(x0 - s * 2, y0 - s * 2, QN * s + s * 4, QN * s + s * 4, 7);
  for (let r = 0; r < QN; r++) for (let c = 0; c < QN; c++) {
    const on = QGRID.g[r][c], x = x0 + c * s, y = y0 + r * s;
    if (o.bite && QBITE(r, c) && hash(r * 5 + c * 11) < o.bite * 1.6) { rect(x, y, s, s, o.biteCol ?? 4); continue; }
    if (o.miss && o.miss(r, c)) { rect(x, y, s, s, 5); if (s >= 8) text('?', x + 1, y, 10, 1); continue; }
    const col = o.col ? o.col(r, c, on) : null;
    if (col != null) rect(x, y, s, s, col); else if (on) rect(x, y, s, s, 0);
  }
}
function qrPhone(x, y, t, ok, scanning) {   // a phone pointing at the code
  rect(x - 32, y - 52, 64, 104, 0); rect(x - 30, y - 50, 60, 100, 5); rect(x - 26, y - 44, 52, 80, ok ? 3 : 1);
  if (scanning && !ok) { const sy = y - 44 + Math.round(((pstep(t) * 1.4) % 1) * 78); rect(x - 26, sy, 52, 2, 8); }
  if (ok) { line(x - 12, y - 4, x - 4, y + 6, 11); line(x - 12, y - 3, x - 4, y + 7, 11); line(x - 4, y + 6, x + 14, y - 14, 11); line(x - 4, y + 7, x + 14, y - 13, 11); }
  rect(x - 6, y + 40, 12, 4, 6);
}

// shared by the hook and the ending
function qrHookFrame(t, T) {
  qrBg(1, 0);
  const bite = clamp((t - T.wreck + 0.1) / 0.35);
  const b = bite > 0 && bite < 1 ? (Math.floor(t * STEP) % 2 ? 2 : -2) : 0;
  qrCode({ x: QX + b, bite, biteCol: 4 });
  if (bite > 0) for (let i = 0; i < 10; i++) { const x = QX + 19 * QS + Math.cos(i) * 52, y = QY + 14 * QS + Math.sin(i * 1.7) * 50; rect(x, y, 3, 3, 4); }
  const ok = t >= T.works - 0.05;
  qrPhone(LW / 2, 356, t, ok, t >= T.wreck);
  text(T.title1 ?? 'WRECK A THIRD', LW / 2, 20, 7, 2, { align: 'center', shadow: 2 });
  if (ok) rainbow('STILL WORKS!', LW / 2, 50, 3, t); else text('OF A QR CODE...', LW / 2, 52, 6, 2, { align: 'center' });
  if (ok) { qrBox(LW / 2 + 40, 340, 88, 22, 3, 11); text('SCAN OK', LW / 2 + 84, 347, 11, 1, { align: 'center' }); }
}

// ---------------------------------------------------------------- scenes

PXKIT.scenes.hook = {
  prep(sc) { Object.assign(sc.T, { wreck: cue('wreck'), works: cue('still works') }); },
  sfx(sc, S) { const T = sc.T; S('rip', T.wreck, { gain: -9 }); S('boom', T.wreck + 0.05, { gain: -13 }); S('type', T.wreck + 0.4, { dur: T.works - T.wreck - 0.4, gain: -16 }); S('pin', T.works, { gain: -9 }); },
  review: (sc) => [0.05, sc.T.wreck + 0.5, sc.T.works + 0.3],
  draw(sc, t) { qrHookFrame(t, sc.T); },
};

PXKIT.scenes.squares = {
  prep(sc) { Object.assign(sc.T, { sq: cue('squares') }); },
  sfx(sc, S) { const T = sc.T; S('whooshDown', T.at + 0.05, { gain: -11 }); S('pin', T.sq, { gain: -11 }); },
  review: (sc) => [sc.T.at + 0.4, sc.T.sq + 0.3],
  draw(sc, t, lt) {
    const T = sc.T;
    qrBg(1, 0);
    // zoom in on the top-left: modules get bigger
    const z = ease.inOut(clamp(lt / 0.9)), s = Math.round(lerp(QS, 16, z));
    const l = PX.l; l.save(); l.beginPath(); l.rect(10, 96, LW - 20, 290); l.clip();
    qrCode({ x: Math.round(lerp(QX, 22, z)), y: Math.round(lerp(QY, 112, z)), s });
    l.restore(); frame(10, 96, LW - 20, 290, 7, 2);
    qrBanner(t >= T.sq - 0.05 ? 'JUST SQUARES' : 'ZOOM IN', 40, 7, 3);
    if (t >= T.sq - 0.05) { qrBox(60, 396, 60, 24, 0, 7); text('BLACK', 90, 404, 7, 1, { align: 'center' }); qrBox(150, 396, 60, 24, 7, 0); text('WHITE', 180, 404, 0, 1, { align: 'center' }); }
  },
};

PXKIT.scenes.bits = {
  prep(sc) { Object.assign(sc.T, { one: cue('one'), zero: cue('zero') }); },
  sfx(sc, S) { const T = sc.T; S('pin', T.one, { gain: -11 }); S('pin', T.zero, { gain: -10 }); S('type', T.zero + 0.2, { dur: T.end - T.zero - 0.2, gain: -15 }); },
  review: (sc) => [sc.T.one + 0.3, sc.T.zero + 0.5],
  draw(sc, t) {
    const T = sc.T, s = 16, x0 = 22, y0 = 112;
    qrBg(1, 0);
    const show = clamp((t - T.one + 0.1) / Math.max(0.3, T.end - T.one));
    const l = PX.l; l.save(); l.beginPath(); l.rect(10, 96, LW - 20, 290); l.clip();
    rect(10, 96, LW - 20, 290, 7);
    for (let r = 0; r < 18; r++) for (let c = 0; c < 15; c++) {
      const on = QGRID.g[r][c], x = x0 + c * s, y = y0 + r * s, lab = hash(r * 3.1 + c * 1.3) < show * 1.4;
      if (on) rect(x, y, s, s, 0);
      if (lab && !(t < T.zero && !on)) text(on ? '1' : '0', x + 5, y + 5, on ? 11 : 12, 1);
    }
    l.restore(); frame(10, 96, LW - 20, 290, 7, 2);
    qrBanner(t >= T.zero - 0.05 ? 'BLACK = 1  WHITE = 0' : 'BLACK = 1', 40, t >= T.zero - 0.05 ? 10 : 11, 2, 0, 7);
    text('01001000 01001001', LW / 2, 400, 11, 1, { align: 'center' });
  },
};

PXKIT.scenes.corners = {
  prep(sc) { Object.assign(sc.T, { boxes: cue('three big boxes'), up: cue('which way') }); },
  sfx(sc, S) { const T = sc.T; S('pin', T.boxes, { gain: -11 }); S('pin', T.boxes + 0.25, { gain: -12 }); S('pin', T.boxes + 0.5, { gain: -13 }); S('whoosh', T.up - 0.2, { gain: -11 }); S('stamp', T.up + 0.3, { gain: -10 }); },
  review: (sc) => [sc.T.boxes + 0.6, sc.T.up + 0.5],
  draw(sc, t, lt) {
    const T = sc.T;
    qrBg(1, 0);
    // the code arrives tilted, then snaps upright
    const ang = lerp(0.9, 0, ease.out(clamp((t - T.up + 0.2) / 0.5)));
    const l = PX.l, cx = LW / 2, cy = QY + (QN * QS) / 2 + 10;
    l.save(); l.translate(cx, cy); l.rotate(Math.round(ang * 12) / 12); l.translate(-cx, -cy);
    const glow = t >= T.boxes - 0.05;
    qrCode({ y: QY + 10, col: (r, c, on) => { const f = (r < 7 && c < 7) || (r < 7 && c >= QN - 7) || (r >= QN - 7 && c < 7); if (!f || !glow) return null; const i = r < 7 && c < 7 ? 0 : r < 7 ? 1 : 2; const lit = t >= T.boxes + i * 0.25 - 0.05; return on ? (lit && blink(t, 3) ? 8 : 0) : null; } });
    l.restore();
    qrBanner(t >= T.up - 0.05 ? 'THIS WAY UP!' : glow ? '3 CORNER BOXES' : 'FIND THE CODE', 40, t >= T.up - 0.05 ? 11 : 8, 2, 0, t >= T.up - 0.05 ? 11 : 8);
    if (t >= T.up + 0.3) { for (let j = 0; j < 8; j++) rect(cx - j, 388 + j, 2 * j + 1, 1, 11); rect(cx - 2, 396, 5, 18, 11); }
  },
};

PXKIT.scenes.trick = {
  prep(sc) { Object.assign(sc.T, { trick: cue('trick'), backup: cue('extra backup'), math: cue('clever math') }); },
  sfx(sc, S) { const T = sc.T; S('riser', T.at, { dur: T.trick - T.at + 0.2, gain: -14 }); S('stamp', T.trick, { gain: -10 }); S('zip', T.backup, { gain: -10 }); S('type', T.math, { dur: T.end - T.math, gain: -14 }); },
  review: (sc) => [sc.T.trick + 0.3, sc.T.backup + 0.4, sc.T.math + 0.5],
  draw(sc, t) {
    const T = sc.T, bk = t >= T.backup - 0.05;
    qrBg(1, 0);
    const fill = clamp((t - T.backup) / 0.8);
    qrCode({ col: (r, c, on) => { if (!bk || QGRID.fixed[r][c]) return null; const isB = (r * QN + c) % 5 < 2; if (!isB) return on ? 12 : null; return hash(r * 7 + c * 3) < fill ? (on ? 9 : 15) : (on ? 0 : null); } });
    if (!bk) { if (t >= T.trick - 0.05) rainbow("HERE'S THE TRICK", LW / 2, 40, 2, t); }
    else { qrBox(16, 20, 238, 60, 0, 7); rect(30, 32, 10, 10, 12); text('MESSAGE', 48, 34, 12, 1); rect(30, 54, 10, 10, 9); text('BACKUP (MATH)', 48, 56, 9, 1); }
    if (t >= T.math - 0.05) { qrBox(30, 362, 210, 40, 0, 9); const sy = ['+', 'X', '=', '%', '/']; text(Array.from({ length: 9 }, (_, i) => sy[Math.floor(hash(i + Math.floor(t * STEP)) * 5)]).join(' '), LW / 2, 368, 10, 1, { align: 'center' }); text('CLEVER MATH', LW / 2, 384, 9, 1, { align: 'center' }); }
  },
};

PXKIT.scenes.rebuild = {
  prep(sc) { Object.assign(sc.T, { scr: cue('scratched'), cov: cue('covered'), reb: cue('rebuilds'), bits: cue('missing bits') }); },
  sfx(sc, S) { const T = sc.T; S('rip', T.scr, { gain: -10 }); S('slap', T.cov, { gain: -11 }); S('riser', T.reb - 0.1, { dur: T.end - T.reb, gain: -14 }); S('type', T.reb, { dur: T.end - T.reb, gain: -14 }); S('pin', T.end - 0.15, { gain: -10 }); },
  review: (sc) => [sc.T.scr + 0.3, sc.T.cov + 0.3, sc.T.reb + 0.4, sc.T.end - 0.1],
  draw(sc, t) {
    const T = sc.T;
    qrBg(1, 0);
    const dmg = t >= T.scr - 0.05, cov = t >= T.cov - 0.05, k = clamp((t - T.reb) / Math.max(0.4, T.end - T.reb - 0.2));
    qrCode({ miss: (r, c) => dmg && QBITE(r, c) && hash(r * 13 + c * 17) >= k });
    if (dmg && t < T.reb) for (let i = 0; i < 4; i++) { const y = QY + 80 + i * 18; line(QX + 110, y, QX + 200, y + 24, 6); }
    if (cov && t < T.reb) { rect(QX + 128, QY + 94, 60, 40, 8); rect(QX + 132, QY + 98, 52, 4, 14); text('GUM', QX + 158, QY + 110, 7, 1, { align: 'center' }); }
    if (t >= T.reb - 0.05) {
      qrBox(16, 20, 238, 60, 0, 7); text('REBUILDING...', LW / 2, 30, 7, 1, { align: 'center' });
      frame(30, 46, 210, 14, 7); rect(32, 48, Math.round(206 * k), 10, 11);
    } else qrBanner(cov ? 'COVERED!' : dmg ? 'SCRATCHED!' : 'DAMAGE', 40, 8, 3, 0, 8);
    if (k >= 1) qrBanner('FIXED!', 380, 11, 3, 0, 11);
  },
};

PXKIT.scenes.end = {
  prep(sc) { Object.assign(sc.T, { wreck: cue('wreck#2'), works: 1e9, title1: 'WRECK A THIRD' }); },
  sfx(sc, S) { const T = sc.T; S('rip', T.wreck, { gain: -9 }); S('boom', T.wreck + 0.05, { gain: -13 }); S('type', T.wreck + 0.4, { dur: DURATION - T.wreck - 0.4, gain: -16 }); },
  review: (sc) => [sc.T.at + 0.3, sc.T.wreck + 0.5, DURATION - 0.1],
  draw(sc, t) {
    const T = sc.T;
    if (t < T.wreck - 0.1) {
      qrBg(1, 0); qrCode({});
      text("THAT'S WHY", LW / 2, 20, 7, 2, { align: 'center', shadow: 2 }); text('YOU CAN...', LW / 2, 52, 6, 2, { align: 'center' });
      qrPhone(LW / 2, 356, t, false, false);
      return;
    }
    qrHookFrame(t, T);
  },
};
