// Collage kit: "What Happens If an Elevator Cable Snaps". Cut-outs: man, scissors, axe, crowd, cable, strongman, wheel, speaker;
// prints: otis1854 (painting of the 1854 Crystal Palace demo), patent (Otis's 1861 patent drawing, NARA), both public domain.
'use strict';

const LF = { mustard: '#f2b134', kraft: '#d9c3a0', brown: '#3b2a1e', steel: '#5b8bb5', orange: '#e85d3a', red: '#d62828', cream: '#f3ecdc', navy: '#1b2a49', yellow: '#f7d046' };
CLKIT.accent = LF.yellow;
const OTIS = { otis: [0.6, 0.375], platform: [0.57, 0.5], rope: [0.645, 0.18] };

// the elevator car: steel paper box, interior with the passenger, doors frame and a floor display
function car(c, x, y, w, h, t, o = {}) {
  const ins = 34;
  c.save(); c.translate(x, y); c.rotate(o.rot || 0);
  paper(c, SH.crect(w, h), '#c3cbd2', { seed: 61, depth: 2 });
  const ix = -w / 2 + ins, iy = -h / 2 + ins + 30, iw = w - ins * 2, ih = h - ins * 2 - 30;
  paper(c, SH.rect(ix, iy, iw, ih), '#efe4cd', { seed: 62, depth: 0 });
  c.save(); c.beginPath(); c.rect(ix, iy, iw, ih); c.clip();
  c.fillStyle = 'rgba(120,100,70,0.12)'; for (let i = 1; i < 4; i++) c.fillRect(ix + (iw * i) / 4 - 2, iy, 4, ih);
  if (o.speaker) cut(c, 'speaker', ix + iw - 70, iy + 90, { h: 160, rot: -0.2, e: o.speaker, sh: 0.6 });
  cut(c, 'man', o.manX ?? 0, iy + ih + 6, { h: ih * 0.98, ay: 1, sh: 0.8, seed: 9 });
  c.restore();
  c.fillStyle = '#7d8790'; c.fillRect(ix - 8, iy, 8, ih); c.fillRect(ix + iw, iy, 8, ih); c.fillRect(ix - 8, iy + ih - 4, iw + 16, 12);
  // floor display
  c.fillStyle = INK; c.beginPath(); c.roundRect(-70, -h / 2 + 10, 140, 46, 6); c.fill();
  c.font = `40px ${FONT.mono}`; c.fillStyle = o.dispCol || '#ff5a3c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(o.disp || '07', 0, -h / 2 + 34);
  c.restore();
}
function floors(c, off) {  // stencilled floor numbers on the shaft wall, scrolling up as the car falls
  c.save(); c.font = `120px ${FONT.mono}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(60,35,0,0.28)';
  for (let k = -1; k < 6; k++) { const y = ((k * 760 - off) % (760 * 6) + 760 * 6) % (760 * 6) - 300, n = 9 - Math.floor((k * 760 - off) / 760); c.fillText(String(((n % 10) + 10) % 10), 115, y); c.fillText(String(((n % 10) + 10) % 10), 965, y); }
  c.restore();
}
function rails(c, x1, x2, y0, y1, teeth) {
  for (const [x, dir] of [[x1, 1], [x2, -1]]) {
    paper(c, SH.rect(x - 22, y0, 44, y1 - y0), '#2b2b2b', { seed: x | 0, depth: 1.5 });
    if (teeth) { const pts = []; for (let y = y0; y < y1; y += 56) pts.push([x + dir * 22, y], [x + dir * 52, y + 44], [x + dir * 22, y + 56]); pts.push([x + dir * 22, y1]); poly(c, pts); c.fillStyle = LF.yellow; c.fill(); }
  }
}
function rope(c, x, y0, y1, o = {}) {
  c.save(); c.lineCap = 'round';
  c.strokeStyle = o.dark || '#6b4f2a'; c.lineWidth = (o.w || 16) + 6; c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y1); c.stroke();
  c.strokeStyle = o.col || '#c9a46a'; c.lineWidth = o.w || 16; c.stroke();
  c.strokeStyle = o.dark || '#6b4f2a'; c.lineWidth = 3;
  for (let y = y0; y < y1 - 10; y += 18) { c.beginPath(); c.moveTo(x - (o.w || 16) / 2, y); c.lineTo(x + (o.w || 16) / 2, y + 12); c.stroke(); }
  c.restore();
}
function cableLine(c, x, y0, y1, o = {}) {
  c.save(); c.lineCap = 'butt'; c.globalAlpha = o.alpha ?? 1;
  c.strokeStyle = o.glow || '#3c4248'; c.lineWidth = o.w || 10; c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y1); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 2; c.setLineDash([6, 8]); c.stroke();
  c.restore();
}
function sparks(c, t, at, x, y, dir, seed) {
  if (t < at) return;
  const R = rng(seed + Math.floor(st(t) * 12) * 3);
  for (let i = 0; i < 9; i++) {
    const a = (dir > 0 ? 0 : Math.PI) + (R() - 0.5) * 2.2 - 0.5, d = 30 + R() * 140, s = 14 + R() * 18;
    c.save(); c.translate(x + Math.cos(a) * d, y + Math.sin(a) * d); c.rotate(a);
    paper(c, [[-s, -s * 0.3], [s, 0], [-s, s * 0.3]], R() < 0.5 ? '#ffd23f' : '#ff8c1a', { seed: i + seed, depth: 0, grain: false });
    c.restore();
  }
}

CLKIT.scenes.hook = {
  prep(sc) { Object.assign(sc.T, { sc: cue('just'), snap: cue('snapped'), dont: cue("Don't"), panic: cue('panic') }); shake(sc.T.snap, 22, 0.4); shake(sc.T.dont, 30, 0.25); flash(sc.T.snap, '#fff', 0.06); },
  sfx(sc, S) { S('slap', sc.T.sc); S('snip', sc.T.snap - 0.05); S('snap', sc.T.snap); S('fallS', sc.T.snap + 0.1); S('clunk', sc.T.dont); },
  draw(c, sc, t) {
    const T = sc.T, cut0 = t >= T.snap, stop = t >= T.dont;
    sheet(c, LF.mustard, { ht: [W, H, '#e09a1c', 1200, 30] });
    const fall0 = cut0 ? (stop ? 1 : ez(t, T.snap, T.dont, ease.in)) : 0;
    floors(c, fall0 * 1500);
    rails(c, 230, 850, -40, H + 40);
    const fall = cut0 ? (stop ? 1 : ez(t, T.snap, T.dont, ease.in)) : 0, cy = 820 + fall * 380 - (stop ? Math.max(0, 1 - (st(t) - T.dont) * 8) * 30 : 0);
    if (!cut0) rope(c, 540, -40, cy - 300, { col: '#9aa3ab', dark: '#3c4248', w: 18 });
    else { const up = ez(t, T.snap, T.snap + 0.4, ease.out); rope(c, 540, -40, lerp(380, 120, up), { col: '#9aa3ab', dark: '#3c4248', w: 18 }); rope(c, 540 + Math.sin(st(t) * 20) * 10, cy - 300 - lerp(0, 120, up) * 0.4, cy - 300, { col: '#9aa3ab', dark: '#3c4248', w: 18 }); }
    if (cut0 && !stop) motionLines(c, 540, cy - 340, 0, 1, 7, 160, { spread: 420, w: 7, seed: 3 });
    car(c, 540, cy, 520, 640, t, { disp: cut0 ? '!!' : '07' });
    if (t >= T.sc && t < T.snap + 0.35) {
      const closing = t >= T.snap - 0.05;
      cut(c, 'scissors', 600, 400, { h: 300, rot: closing ? -0.5 : -0.8, e: enter(t, T.sc, 'right'), sh: 2 });
    }
    if (cut0 && !stop) headline(c, 'SNAP!', 540, 240, 230, { e: enter(t, T.snap, 'slap'), color: STICKER, rot: -0.06 });
    if (stop) { mTicks(c, 540, cy - 340, 40, 5, ez(t, T.dont, T.dont + 0.15), { color: INK, w: 9, len: 50 }); label(c, "DON'T PANIC", 540, 220, 64, { e: enter(t, T.panic, 'slap'), bg: INK, fg: LF.yellow, rot: -0.03 }); }
  },
  review: (sc) => [0.5, sc.T.snap + 0.4, sc.T.panic + 0.3],
};

CLKIT.scenes.otis = {
  prep(sc) { Object.assign(sc.T, { yr: cue('1854'), man: cue('a man'), name: cue('Elisha'), plat: cue('platform'), crowd: cue('crowd'), order: cue('gave an order') }); },
  sfx(sc, S) { S('stamp', sc.T.yr); S('slap', sc.T.yr + 0.3); S('marker', sc.T.name, { dur: 0.4, gain: -6 }); S('marker', sc.T.plat, { dur: 0.4, gain: -6 }); S('slap', sc.T.crowd); S('crowdS', sc.T.crowd); },
  cam: (sc, t) => ({ z: 1 + ez(t, sc.T.yr, sc.T.order + 0.8, ease.inOutSine) * 0.08 }),
  draw(c, sc, t) {
    const T = sc.T;
    sheet(c, LF.kraft, { ht: [0, 0, '#c9ae86', 1100, 30] });
    tornStrip(c, -40, 1260, 1160, 240, 'news', { seed: 15, rot: 0.05 });
    const PH = 1040, PW = PH * imgW('otis1854') / imgH('otis1854'), PX = 540, PY = 800;
    cut(c, 'otis1854', PX, PY, { h: PH, mode: 'sepia', border: 22, rot: -0.025, e: enter(t, T.yr + 0.3, 'slap'), sh: 2 });
    tape(c, 200, 290, 240, -0.5, 4); tape(c, 890, 300, 240, 0.45, 5);
    const pp = ([u, v]) => [PX + (u - 0.5) * PW, PY + (v - 0.5) * PH];
    ransom(c, '1854', 540, 200, 170, { at: T.yr, seed: 7, acc: LF.red, maxW: 560 });
    if (t >= T.name) {
      const [ox, oy] = pp(OTIS.otis);
      mCircle(c, ox, oy, 90, 120, ez(t, T.name, T.name + 0.4), { color: LF.red, w: 12, seed: 3 });
      mArrow(c, 230, 560, ox - 100, oy - 30, ez(t, T.name + 0.15, T.name + 0.5), { color: LF.red, w: 12, bend: -0.25 });
      label(c, 'ELISHA OTIS', 250, 500, 46, { e: enter(t, T.name, 'slap'), bg: LF.red, rot: -0.05 });
    }
    if (t >= T.plat) { const [px, py] = pp(OTIS.platform); mUnder(c, px - 200, px + 200, py + 70, ez(t, T.plat, T.plat + 0.3), { color: LF.yellow, w: 16 }); }
    if (t >= T.crowd) { mArrow(c, 900, 1330, 760, 1180, ez(t, T.crowd, T.crowd + 0.3), { color: LF.yellow, w: 12, bend: 0.2 }); label(c, 'THE CROWD', 800, 1380, 44, { e: enter(t, T.crowd, 'slap'), bg: LF.yellow, fg: INK, rot: 0.04 }); }
  },
  review: (sc) => [sc.T.name + 0.6, sc.T.crowd + 0.5],
};

CLKIT.scenes.cut = {
  prep(sc) { Object.assign(sc.T, { cut: cue('Cut the rope'), whack: cue('Whack'), drop: cue('dropped'), few: cue('a few'), stop: cue('stopped') }); shake(sc.T.whack, 26, 0.35); shake(sc.T.stop, 20, 0.25); flash(sc.T.whack, '#fff', 0.06); },
  sfx(sc, S) { S('slap', sc.T.cut); S('whoosh', sc.T.whack - 0.15); S('axe', sc.T.whack); S('gasp', sc.T.whack + 0.1); S('fallS', sc.T.drop, { gain: -6 }); S('clunk', sc.T.drop + 0.35); S('stamp', sc.T.stop); S('cheer', sc.T.stop + 0.3, { gain: -4 }); },
  draw(c, sc, t) {
    const T = sc.T, cutd = t >= T.whack;
    sheet(c, LF.brown, { ht: [W, 0, '#5a4330', 1100, 30] });
    const dip = t >= T.drop ? ez(t, T.drop, T.drop + 0.33, ease.in) * 70 : 0;
    // a framed close-up of the platform, cut from the painting
    c.save(); paper(c, SH.rect(90, 330, 900, 1080), STICKER, { seed: 21, depth: 2, torn: 0.01 }); c.beginPath(); c.rect(110, 350, 860, 1040); c.clip();
    cut(c, 'otis1854', 520, 900 + dip, { h: 2100, ax: 0.6, ay: 0.4, mode: 'sepia', border: 0, sh: 0, boil: 1 });
    c.restore();
    // the rope Otis had cut
    if (!cutd) rope(c, 616, 300, 470 + dip, { w: 22 });
    else { rope(c, 616, 300, 380 - ez(t, T.whack, T.whack + 0.3) * 50, { w: 22 }); rope(c, 616 + Math.sin(st(t) * 14) * 8, 430 + dip, 470 + dip, { w: 22 }); }
    const swing = ez(t, T.whack - 0.2, T.whack, ease.in);
    cut(c, 'axe', 900, 720, { h: 520, rot: lerp(0.3, -0.76, swing), ax: 0.5, ay: 0.95, e: enter(t, T.cut, 'right'), sh: 2 });
    if (cutd && t < T.drop + 0.4) burst(c, 640, 400, 210, { e: enter(t, T.whack, 'slap'), text: 'WHACK!', fill: LF.yellow, n: 14, seed: 5 });
    ransom(c, 'CUT THE ROPE!', 540, 210, 96, { at: T.cut, seed: 13, acc: LF.red, stagger: 0.03 });
    if (t >= T.few && t < T.stop) {
      const k = ez(t, T.few, T.few + 0.3);
      marker(c, [[230, 1000], [170, 1000], [170, 1140], [230, 1140]], k, { color: LF.yellow, w: 14 });
      label(c, 'A FEW INCHES', 330, 1210, 44, { e: enter(t, T.few + 0.1, 'slap'), bg: LF.yellow, fg: INK, rot: 0.04 });
    }
    if (t >= T.stop) headline(c, 'STOPPED.', 560, 1330, 200, { e: enter(t, T.stop, 'slap'), color: LF.red, shadowCol: INK, rot: -0.08, strip: STICKER });
  },
  review: (sc) => [sc.T.whack + 0.15, sc.T.few + 0.4, sc.T.stop + 0.4],
};

CLKIT.scenes.teeth = {
  prep(sc) { Object.assign(sc.T, { teeth: cue('Steel teeth'), sprang: cue('sprang'), bit: cue('bit'), rails: cue('rails#1') }); shake(sc.T.bit, 18, 0.3); },
  sfx(sc, S) { S('slap', sc.T.at + 0.05); S('spring', sc.T.sprang); S('clunk', sc.T.bit); S('pin', sc.T.rails); },
  draw(c, sc, t) {
    const T = sc.T;
    sheet(c, LF.cream, { ht: [0, H, '#e6d9bd', 1100, 30] });
    cut(c, 'patent', 540, 330, { w: 960, mode: 'sepia', border: 16, rot: 0.03, e: enter(t, T.at + 0.05, 'slap'), sh: 1.5 });
    tape(c, 120, 140, 200, -0.6, 9); tape(c, 980, 520, 200, -0.5, 10);
    rails(c, 250, 830, 640, 1470, true);
    const out = ez(t, T.sprang, T.sprang + 0.2, ease.back), dip = t < T.bit ? ez(t, T.teeth, T.bit, ease.in) * 80 : 80;
    const py = 1000 + dip;
    // platform, leaf spring and the two pawls
    paper(c, SH.rect(330, py, 420, 60), '#8a5a35', { seed: 41, depth: 2 });
    marker(c, [[350, py - 6], [450, py - 60], [540, py - 74], [630, py - 60], [730, py - 6]], 1, { color: INK, w: 12, boil: 1.5 });
    for (const [sx, dir] of [[330, -1], [750, 1]]) {
      c.save(); c.translate(sx, py + 10); c.rotate(dir * lerp(0.9, 0, out));
      paper(c, SH.rect(dir < 0 ? -72 : 0, -14, 72, 28), LF.red, { seed: sx, depth: 1.5 }); c.restore();
    }
    if (t >= T.sprang) { mTicks(c, 300, py, 40, 3, 1, { color: INK, w: 8, a0: Math.PI, len: 34 }); mTicks(c, 780, py, 40, 3, 1, { color: INK, w: 8, a0: 0, len: 34 }); }
    if (t >= T.teeth) label(c, 'STEEL TEETH', 540, 640, 50, { e: enter(t, T.teeth, 'slap'), bg: INK, fg: LF.yellow, rot: -0.03 });
    if (t >= T.bit) burst(c, 860, 1250, 150, { e: enter(t, T.bit, 'slap'), text: 'CHOMP', fill: LF.yellow, n: 12, seed: 8, size: 70 });
  },
  review: (sc) => [sc.T.bit + 0.4],
};

CLKIT.scenes.cables = {
  prep(sc) { Object.assign(sc.T, { today: cue('Today'), hangs: cue('hangs'), several: cue('several'), each: cue('each one'), whole: cue('whole car') }); },
  sfx(sc, S) { S('slap', sc.T.today); S('pop', sc.T.several); S('pop', sc.T.several + 0.12); S('pop', sc.T.several + 0.24); S('snip', sc.T.each + 0.1); S('slap', sc.T.whole - 0.3); S('pin', sc.T.whole + 0.3); },
  draw(c, sc, t) {
    const T = sc.T;
    sheet(c, LF.steel, { ht: [W, 0, '#79a6cc', 1100, 30] });
    ransom(c, 'TODAY', 540, 180, 140, { at: T.today, seed: 17, acc: LF.yellow, maxW: 600 });
    const cx = 400, cy = 1000, n = 6;
    for (let i = 0; i < n; i++) {
      const x = cx - 125 + i * 50, on = ez(t, T.several + i * 0.06, T.several + 0.2 + i * 0.06);
      const keep = i === 2, fade = keep ? 1 : 1 - ez(t, T.each + 0.1, T.each + 0.4);
      if (on > 0 && fade > 0) cableLine(c, x, -40, lerp(-40, cy - 300, on), { w: keep && t >= T.each ? 16 : 11, glow: keep && t >= T.each ? LF.yellow : '#30363b', alpha: fade });
    }
    car(c, cx, cy, 420, 600, t, { disp: '12' });
    if (t >= T.several) label(c, 'x6 CABLES', 400, 380, 48, { e: enter(t, T.several + 0.3, 'slap'), bg: INK, rot: -0.04 });
    if (t >= T.each) {
      cut(c, 'strongman', 820, 1140, { h: 820, mode: 'ht', e: enter(t, T.each + 0.25, 'right'), sh: 2 });
      cut(c, 'cable', 830, 520, { h: 280, e: enter(t, T.each, 'pop'), rot: 0.1 });
    }
    if (t >= T.whole) label(c, '1 CABLE = WHOLE CAR', 540, 1390, 46, { e: enter(t, T.whole, 'slap'), bg: LF.yellow, fg: INK, rot: 0.03 });
  },
  review: (sc) => [sc.T.several + 0.6, sc.T.whole + 0.5],
};

CLKIT.scenes.brake = {
  prep(sc) { Object.assign(sc.T, { falls: cue('falls'), fast: cue('fast'), wheel: cue('spinning'), trip: cue('trips'), clamp: cue('Clamps'), grab: cue('grab'), stop: cue('Stop') }); shake(sc.T.grab, 18, 0.5); shake(sc.T.stop, 30, 0.3); flash(sc.T.stop, '#fff', 0.06); },
  sfx(sc, S) { S('fallS', sc.T.falls); S('whir', sc.T.wheel); S('click', sc.T.trip); S('screech', sc.T.grab); S('clunk', sc.T.stop); S('stamp', sc.T.stop + 0.05); },
  draw(c, sc, t) {
    const T = sc.T;
    sheet(c, LF.orange, { ht: [0, H, '#ff7f5a', 1200, 30] });
    rails(c, 210, 870, -40, H + 40);
    // car speed: falls from `falls`, clamps from `grab`, dead stop at `stop`
    const v = t < T.falls ? 0 : t < T.grab ? ez(t, T.falls, T.fast + 0.4) : t < T.stop ? 1 - ez(t, T.grab, T.stop) : 0;
    const yy = 1050 + (t < T.falls ? 0 : Math.min(1, (st(t) - T.falls) / (T.stop - T.falls)) * 120);
    if (v > 0.2) motionLines(c, 540, yy - 380, 0, 1, 8, 200 * v, { spread: 500, w: 7, seed: 9 });
    // governor: wheel up top, its rope runs down beside the car
    const spin = (st(t) - T.at) * (1 + v * 14);
    cableLine(c, 790, 400, yy - 60, { w: 6 });
    cut(c, 'wheel', 690, 330, { h: 330, rot: spin, e: enter(t, T.wheel - 0.6, 'pop'), sh: 1.5, boil: 0.5 });
    if (t >= T.wheel) mCircle(c, 690, 330, 210, 210, ez(t, T.wheel, T.wheel + 0.4), { color: STICKER, w: 10, seed: 4 });
    car(c, 540, yy, 500, 620, t, { disp: v > 0.3 ? '!!' : '03' });
    // clamp jaws grabbing the rails
    const jaw = ez(t, T.clamp, T.grab, ease.back);
    for (const [x, dir] of [[210, 1], [870, -1]]) {
      const jx = x + dir * lerp(90, 34, jaw);
      paper(c, SH.rect(jx - 30, yy + 210, 60, 110), LF.yellow, { seed: x + 3, depth: 2 });
      if (t >= T.grab && t < T.stop + 0.2) sparks(c, t, T.grab, x, yy + 230, -dir, x);
    }
    if (t >= T.trip) { burst(c, 330, 380, 120, { e: enter(t, T.trip, 'slap'), text: 'TRIP!', fill: STICKER, n: 11, seed: 4, size: 64 }); }
    if (t >= T.clamp) label(c, 'CLAMPS', 540, 1460, 52, { e: enter(t, T.clamp, 'slap'), bg: INK, fg: LF.yellow });
    if (t >= T.stop) headline(c, 'STOP.', 540, 760, 300, { e: enter(t, T.stop, 'slap'), color: STICKER, shadowCol: INK, rot: -0.06 });
  },
  review: (sc) => [sc.T.wheel + 0.4, sc.T.grab + 0.3, sc.T.stop + 0.3],
};

const NOTE = (c, x, y, s, col, seed) => {
  c.save(); c.translate(x, y); c.scale(s, s);
  paper(c, [...SH.ellipse(0, 0, 30, 22, 18)].map(([a, b]) => [a * 0.9 - b * 0.3, b + a * 0.3]), col, { seed, depth: 1 });
  paper(c, SH.rect(18, -120, 12, 120), col, { seed: seed + 1, depth: 0 });
  paper(c, [[18, -120], [70, -90], [70, -60], [30, -84]], col, { seed: seed + 2, depth: 0 });
  c.restore();
};
CLKIT.scenes.end = {
  prep(sc) { Object.assign(sc.T, { scary: cue('scariest'), music: cue('music') }); },
  sfx(sc, S) { S('slap', sc.T.scary); S('muzak', sc.T.scary + 0.2, { gain: -8 }); S('stamp', sc.T.music); },
  draw(c, sc, t) {
    const T = sc.T;
    sheet(c, LF.mustard, { ht: [W, H, '#e09a1c', 1200, 30] });
    floors(c, 0);
    rails(c, 230, 850, -40, H + 40);
    rope(c, 540, -40, 520, { col: '#9aa3ab', dark: '#3c4248', w: 18 });
    car(c, 540, 820, 520, 640, t, { disp: '07', speaker: enter(t, T.scary, 'pop') });
    if (t >= T.scary) for (let i = 0; i < 5; i++) {
      const u = ((st(t) - T.scary) * 0.35 + i / 5) % 1, x = 260 + i * 140 + Math.sin(u * 9 + i) * 30, y = 1300 - u * 1100;
      NOTE(c, x, y, 0.9, i % 2 ? INK : LF.red, i * 7 + 3);
    }
    if (t >= T.music) ransom(c, 'THE MUSIC', 540, 220, 130, { at: T.music, seed: 23, acc: LF.red, maxW: 800 });
  },
  review: (sc) => [sc.T.music + 0.4],
};

CLKIT.warm = () => {
  for (const [id, m, b] of [['man', 'color'], ['scissors', 'color'], ['axe', 'color'], ['crowd', 'sepia'], ['cable', 'color'], ['strongman', 'ht'], ['wheel', 'color'],
    ['speaker', 'color'], ['otis1854', 'sepia', 22], ['otis1854', 'sepia', 0], ['patent', 'sepia', 16]]) if (CL.img[id]) treated(id, m, b);
};
