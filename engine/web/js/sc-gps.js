// "Your Phone Never Talks to GPS Satellites" (shorts/gps-listen): told on the phone that is finding itself.
// hook (Maps with a blue dot; TRANSMITTING 0 bytes, LISTENING) -> sats (Earth with ~30 orbiting satellites, atomic clock)
// -> shout (satellite messages pour in: exact time + position) -> late (each message is late by a tiny moment ->
// distance) -> fix (four distance rings cross at one spot: you) -> end (back to Maps)
'use strict';

SCKIT.clock = () => '12:00';
const GP_SATS = [['SAT-07', '#ff9f0a', 0.0681, 20400], ['SAT-12', '#64d2ff', 0.0720, 21600], ['SAT-19', '#bf5af2', 0.0750, 22500], ['SAT-24', '#30d158', 0.0701, 21000]];

function gpMap(c, t) {   // a simple dark street map
  c.fillStyle = '#1b2230'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#22314a'; for (let i = 0; i < 9; i++) c.fillRect(-100 + i * 150, 0, 6, H);
  c.strokeStyle = '#3a4a66'; c.lineWidth = 34; c.lineCap = 'round';
  [[[0, 700], [1080, 560]], [[200, 0], [420, 1920]], [[0, 1300], [1080, 1450]], [[760, 0], [700, 1920]]].forEach(([a, b]) => { c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); });
  c.strokeStyle = '#2f6f4f'; c.lineWidth = 0; c.fillStyle = '#1f3b2e'; rr(c, 450, 820, 220, 300, 30, '#1f3b2e');
  c.fillStyle = '#1e3a5f'; c.beginPath(); c.ellipse(900, 1700, 260, 160, 0, 0, TAU); c.fill();
}
function gpDot(c, t, x, y, s = 1) {
  const ph = (t * 1.1) % 1;
  c.save(); c.translate(x, y); c.scale(s, s);
  c.globalAlpha = (1 - ph) * 0.5; c.beginPath(); c.arc(0, 0, 40 + ph * 110, 0, TAU); c.fillStyle = UI.blue; c.fill(); c.globalAlpha = 1;
  c.beginPath(); c.arc(0, 0, 44, 0, TAU); c.fillStyle = '#fff'; c.fill(); c.beginPath(); c.arc(0, 0, 32, 0, TAU); c.fillStyle = UI.blue; c.fill();
  c.restore();
}
function gpCard(c, t, at, y, icon, label, val, col) {
  const k = spring(t, at, 0.4); if (k <= 0) return;
  c.save(); c.globalAlpha *= clamp(k * 2); c.translate(W / 2, y); c.scale(lerp(0.8, 1, clamp(k)), lerp(0.8, 1, clamp(k)));
  c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 30; rr(c, -460, -70, 920, 140, 40, 'rgba(36,36,42,0.94)'); c.shadowBlur = 0;
  txt(c, icon, -390, 4, 64, '#fff', 400, 'center', 'middle'); txt(c, label, -320, -12, 38, UI.dim, 600, 'left', 'middle'); txt(c, val, -320, 34, 46, col, 800, 'left', 'middle');
  c.restore();
}
function gpEarth(c, t, x, y, r) {
  const g = c.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r); g.addColorStop(0, '#4fa3ff'); g.addColorStop(1, '#0a3d7a');
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = g; c.fill();
  c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = '#3fae6a';
  for (let i = 0; i < 6; i++) { const cx = x + ((hash(i * 3) * 2 - 1) * r + t * 40 + i * 140) % (2.4 * r) - 1.2 * r, cy = y + (hash(i * 7) - 0.5) * r * 1.3; c.beginPath(); c.ellipse(cx, cy, r * 0.28, r * 0.18, hash(i) * 3, 0, TAU); c.fill(); }
  c.restore();
}
function gpSat(c, x, y, s, col = '#c7c7cc') {
  c.save(); c.translate(x, y); c.scale(s, s);
  rr(c, -70, -10, 46, 20, 4, '#0a84ff'); rr(c, 24, -10, 46, 20, 4, '#0a84ff'); rr(c, -22, -18, 44, 36, 8, col); c.restore();
}

// ---------------------------------------------------------------- scenes

function gpHookFrame(c, t, T) {
  gpMap(c, t);
  gpDot(c, t, 540, 1020);
  gpCard(c, t, T.never, 380, '📡', 'Sending to satellites', '0 bytes. Ever.', UI.red);
  gpCard(c, t, T.listens, 560, '👂', 'GPS', 'Just listening…', UI.green);
}
SCKIT.scenes.hook = {
  prep(sc) { Object.assign(sc.T, { never: -1, listens: cue('listens') - 0.1 }); },
  sfx(sc, S) { const T = sc.T; S('stamp', 0.05, { gain: -11 }); S('pin', T.listens + 0.1, { gain: -10 }); },
  review: (sc) => [0.1, sc.T.listens + 0.5],
  draw(c, sc, t) { gpHookFrame(c, t, sc.T); },
};

SCKIT.scenes.sats = {
  prep(sc) { Object.assign(sc.T, { thirty: cue('About thirty'), circle: cue('circle the Earth'), exact: cue('super exact'), clock: cue('atomic clock') }); mark(sc.T.circle, 0.4); mark(sc.T.exact, 0.3); },
  sfx(sc, S) { const T = sc.T; S('whoosh', T.at + 0.05, { gain: -12 }); S('pin', T.thirty + 0.6, { gain: -12 }); S('whoosh', T.circle, { gain: -13 }); S('slap', T.exact, { gain: -12 }); S('type', T.clock, { dur: T.end - T.clock, gain: -16 }); S('pin', T.clock, { gain: -10 }); },
  review: (sc) => [sc.T.thirty + 0.6, sc.T.clock + 0.5],
  cam: (sc, t) => ({ x: W / 2, y: H / 2, s: 1 + 0.05 * clamp((t - sc.T.at) / 3) }),
  draw(c, sc, t) {
    const T = sc.T;
    c.fillStyle = '#05060c'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 80; i++) { c.fillStyle = `rgba(255,255,255,${0.2 + hash(i) * 0.5})`; c.fillRect(hash(i * 3.1) * W, hash(i * 7.7) * H, 3, 3); }
    gpEarth(c, t, W / 2, 900, 230);
    const n = Math.round(30 * clamp((t - T.thirty + 0.2) / 0.8));
    for (let i = 0; i < n; i++) { const plane = i % 6, a = (i / 30) * TAU * 5 + t * 0.35 + plane, tilt = (plane - 2.5) * 0.35, R = 420; gpSat(c, W / 2 + Math.cos(a) * R, 900 + Math.sin(a) * R * Math.sin(tilt + 0.9) * 0.9, 0.5); }
    txt(c, String(n), W / 2, 300, 160, '#fff', 800, 'center'); txt(c, 'GPS satellites (about)', W / 2, 380, 40, UI.dim, 600, 'center');
    if (t >= T.clock - 0.1) {
      const k = spring(t, T.clock, 0.4), ns = Math.floor((t * 1e9) % 1e9).toString().padStart(9, '0');
      c.save(); c.globalAlpha *= clamp(k * 2); rr(c, 90, 1420, 900, 180, 40, 'rgba(36,36,42,0.94)');
      txt(c, '⚛️ atomic clock', 140, 1480, 38, UI.dim, 600); txt(c, '12:00:00.' + ns, 140, 1560, 62, UI.yellow, 800); c.restore();
    }
  },
};

SCKIT.scenes.shout = {
  prep(sc) { Object.assign(sc.T, { shout: cue('shouting'), time: cue('exact time'), here: cue('where I am') }); },
  sfx(sc, S) { const T = sc.T; [T.shout, T.time, T.time + 0.35, T.here].forEach((x, i) => S('pin', x, { gain: -11 - i })); },
  review: (sc) => [sc.T.shout + 0.4, sc.T.time + 0.6, sc.T.here + 0.5],
  draw(c, sc, t) {
    const T = sc.T;
    c.fillStyle = '#05060c'; c.fillRect(0, 0, W, H);
    txt(c, 'Incoming 📡', 70, 260, 72, '#fff', 700);
    const times = [T.shout, T.time, T.time + 0.35, T.here];
    GP_SATS.forEach(([name, col], i) => {
      notif(c, t, times[i] - 0.05, 340 + i * 200, '🛰️', col, name, i === 0 ? '"It\'s 12:00:00.000000000"' : '"It\'s 12:00:00.000000000"', '"…and I\'m right HERE, 20,200 km up"');
    });
    if (t >= T.here) txt(c, 'They only send. Your phone only listens.', W / 2, 1300, 46, UI.yellow, 700, 'center');
  },
};

SCKIT.scenes.late = {
  prep(sc) { Object.assign(sc.T, { moment: cue('tiny moment'), late: cue('how late'), far: cue('how far') }); },
  sfx(sc, S) { const T = sc.T; S('whoosh', T.moment, { gain: -12 }); GP_SATS.forEach((_, i) => S('slap', T.late + 0.2 + i * 0.2, { gain: -13 })); GP_SATS.forEach((_, i) => S('pin', T.far + 0.2 + i * 0.18, { gain: -13 })); },
  review: (sc) => [sc.T.moment + 0.5, sc.T.late + 1.0, sc.T.far + 1.0],
  draw(c, sc, t) {
    const T = sc.T;
    c.fillStyle = UI.bg; c.fillRect(0, 0, W, H);
    appHeader(c, 'GPS math');
    // the signal travelling down to the phone
    if (t < T.late) {
      const k = clamp((t - T.moment + 0.2) / 0.9);
      gpSat(c, W / 2, 470, 1.2, '#ff9f0a');
      c.strokeStyle = UI.yellow; c.setLineDash([20, 18]); c.lineWidth = 8; c.beginPath(); c.moveTo(W / 2, 520); c.lineTo(W / 2, lerp(520, 1240, k)); c.stroke(); c.setLineDash([]);
      txt(c, '📱', W / 2, 1320, 120, '#fff', 400, 'center', 'middle');
      txt(c, 'travel time: 0.068 s', W / 2, 1480, 56, UI.yellow, 800, 'center');
      return;
    }
    txt(c, 'late by', 520, 380, 36, UI.dim, 600, 'center'); txt(c, '= distance', 860, 380, 36, UI.dim, 600, 'center');
    GP_SATS.forEach(([name, col, dt, km], i) => {
      const y = 480 + i * 200, k1 = spring(t, T.late + 0.2 + i * 0.2, 0.4), k2 = spring(t, T.far + 0.2 + i * 0.18, 0.4);
      if (k1 <= 0) return;
      c.save(); c.globalAlpha *= clamp(k1 * 2); rr(c, 50, y, W - 100, 170, 34, UI.panel);
      c.beginPath(); c.arc(130, y + 85, 40, 0, TAU); c.fillStyle = col; c.fill(); txt(c, name, 190, y + 98, 40, '#fff', 700);
      txt(c, dt.toFixed(4) + ' s', 600, y + 98, 44, UI.yellow, 800, 'center'); c.restore();
      if (k2 > 0) { c.save(); c.globalAlpha *= clamp(k2 * 2); txt(c, km.toLocaleString('en-US') + ' km', 990, y + 98, 44, UI.green, 800, 'right'); c.restore(); }
    });
    if (t >= T.far) txt(c, 'time × speed of light', W / 2, 1380, 46, UI.dim, 600, 'center');
  },
};

SCKIT.scenes.fix = {
  prep(sc) { Object.assign(sc.T, { four: cue('Four satellites'), dist: cue('four distances'), one: cue('only one spot'), fits: cue('fits') }); },
  sfx(sc, S) { const T = sc.T; for (let i = 0; i < 4; i++) S('whoosh', T.four + i * 0.22, { gain: -14 }); S('riser', T.dist, { dur: T.fits - T.dist, gain: -15 }); S('stamp', T.fits, { gain: -9 }); S('pin', T.fits + 0.1, { gain: -10 }); },
  review: (sc) => [sc.T.four + 0.9, sc.T.one + 0.3, sc.T.fits + 0.4],
  draw(c, sc, t) {
    const T = sc.T, you = [540, 1000];
    gpMap(c, t);
    const centers = [[160, 420, 690], [980, 520, 690], [260, 1640, 720], [1000, 1500, 640]];
    centers.forEach(([x, y], i) => { const R = Math.hypot(you[0] - x, you[1] - y), k = ease.out(clamp((t - T.four - i * 0.22) / 0.5)); if (k <= 0) return;
      c.save(); c.strokeStyle = GP_SATS[i][1]; c.lineWidth = 10; c.globalAlpha = 0.85; c.beginPath(); c.arc(x, y, R * k, 0, TAU); c.stroke(); c.restore(); gpSat(c, x, y, 0.8, GP_SATS[i][1]); });
    if (t >= T.fits - 0.05) { gpDot(c, t, you[0], you[1], spring(t, T.fits, 0.4)); const k = spring(t, T.fits + 0.1, 0.4); c.save(); c.globalAlpha *= clamp(k * 2); rr(c, you[0] - 190, you[1] - 210, 380, 100, 50, '#fff'); txt(c, '📍 You are here', you[0], you[1] - 158, 44, '#000', 800, 'center', 'middle'); c.restore(); }
    else if (t >= T.one - 0.05) { c.save(); c.strokeStyle = UI.yellow; c.lineWidth = 8; c.setLineDash([16, 12]); c.beginPath(); c.arc(you[0], you[1], 70 + Math.sin(t * 12) * 8, 0, TAU); c.stroke(); c.restore(); }
  },
};

SCKIT.scenes.end = {
  prep(sc) { Object.assign(sc.T, { never: cue('never talks#2') - 0.1, listens: cue('listens#2') - 0.1 }); },
  sfx(sc, S) { const T = sc.T; S('stamp', T.never + 0.1, { gain: -10 }); S('pin', T.listens + 0.1, { gain: -10 }); },
  review: (sc) => [sc.T.at + 0.5, sc.T.listens + 0.5, DURATION - 0.1],
  draw(c, sc, t) { gpHookFrame(c, t, sc.T); },
};
