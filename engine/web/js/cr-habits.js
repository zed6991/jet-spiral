// "4 Steps to Make Any Habit Stick" (shorts/habit-steps): paper-craft stop-motion.
// hook (willpower battery drains, gears = system, four cards, SAVE THIS) -> 1 shrink (RUN 5K shrinks to shoes, 2-min clock)
// -> 2 stack (coffee -> book chain, if-then card, 94 studies, effect gauge) -> 3 obvious (book on pillow, shoes by door)
// -> 4 never miss twice (calendar of stamps, one miss fine, two misses = QUITTING) -> recap cards + "tonight?"
'use strict';

const outBack = (k) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };
const popk = (t, at, dur = 0.33) => { const k = clamp((stopT(t) - at) / dur); return k <= 0 ? 0 : k >= 1 ? 1 : outBack(k); };
const gone = (t, at, dur = 0.25) => 1 - ease.in(clamp((stopT(t) - at) / dur));
const A = (t, at) => stopT(t) >= at;

// ---------------------------------------------------------------- props

function badge(c, t, n, label, at, color) {
  const s = popk(t, at), s2 = popk(t, at + 0.18);
  if (s > 0) place(c, 190, 330, -0.06, s, 300 + n, t, (c) => {
    piece(c, P.circle(92), color, { seed: 40 + n, depth: 2, torn: 6 });
    c.font = `400 120px ${FONTS.block}`; c.fillStyle = PAL.white; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n), 0, 6);
  });
  if (s2 > 0) place(c, 640, 330, 0.03, s2, 320 + n, t, (c) => strip(c, label, { size: 68, bg: PAL.ink, fg: PAL.white, depth: 2, seed: 50 + n }));
}
function battery(c, level, t) {
  piece(c, P.rrect(70, 40, 8).map(([x, y]) => [x, y - 290]), PAL.ink, { seed: 61, depth: 2 });
  piece(c, P.rrect(300, 540, 34), PAL.ink, { seed: 62, depth: 2, torn: 5 });
  const cols = ['#e63946', '#f4a261', '#f2b134', '#a7c957', '#6a994e'];
  for (let i = 0; i < 5; i++) {
    const on = level > i;
    if (!on) continue;
    c.save(); c.translate(0, 200 - i * 100); piece(c, P.rrect(230, 80, 10), cols[i], { seed: 63 + i, depth: 1 }); c.restore();
  }
}
function gear(c, r, color, seed) { piece(c, P.gear(r, 10), color, { seed, depth: 2 }); piece(c, P.circle(r * 0.28), PAL.cream, { seed: seed + 1, depth: 0.5 }); }
function card(c, n, label, color, seed) {
  piece(c, P.rrect(200, 280, 14), PAL.white, { seed, depth: 2, torn: 4 });
  c.save(); c.translate(0, -40); piece(c, P.circle(56), color, { seed: seed + 1, depth: 1 }); c.restore();
  c.font = `400 70px ${FONTS.block}`; c.fillStyle = PAL.white; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n), 0, -36);
  c.font = `400 26px ${FONTS.block}`; c.fillStyle = PAL.ink; c.fillText(label, 0, 80);
}
function bookmark(c) {
  piece(c, [[-70, -150], [70, -150], [70, 150], [0, 100], [-70, 150]], PAL.red, { seed: 81, depth: 2.5, torn: 4 });
  c.font = `400 34px ${FONTS.block}`; c.fillStyle = PAL.white; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('SAVE', 0, -60); c.fillText('THIS', 0, -16);
}
function runner(c, color) {  // simple cut-paper runner
  piece(c, P.circle(34), color, { seed: 91, depth: 1.5 });
  const limb = (pts, s) => piece(c, pts, color, { seed: s, depth: 1.5 });
  limb([[-14, 40], [16, 40], [26, 140], [-6, 140]], 92);                    // torso
  limb([[-6, 130], [14, 136], [-40, 230], [-62, 222]], 93);                 // back leg
  limb([[4, 132], [24, 128], [70, 200], [52, 214]], 94);                    // front thigh
  limb([[52, 200], [70, 206], [44, 262], [26, 254]], 95);                   // shin
  limb([[0, 56], [18, 66], [-46, 120], [-58, 108]], 96);                    // arm back
  limb([[10, 60], [26, 50], [74, 96], [62, 110]], 97);                      // arm front
}
function clock(c, t, at, color) {
  piece(c, P.circle(150), PAL.white, { seed: 101, depth: 2, torn: 5 });
  piece(c, P.circle(132), color, { seed: 102, depth: 0.5 });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; c.save(); c.rotate(a); c.translate(0, -110); piece(c, P.rect(8, i % 3 ? 14 : 26), PAL.white, { seed: 103 + i, depth: 0.3, amp: 0.4 }); c.restore(); }
  const a = Math.max(0, stopT(t) - at) * 2.2;
  c.save(); c.rotate(a); piece(c, [[-6, 10], [6, 10], [3, -100], [-3, -100]], PAL.ink, { seed: 120, depth: 1 }); c.restore();
  piece(c, P.circle(14), PAL.ink, { seed: 121, depth: 1 });
  c.font = `400 54px ${FONTS.block}`; c.fillStyle = PAL.white; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('2:00', 0, 60);
}
function shoe(c, color, seed) {
  piece(c, [[-170, 30], [150, 30], [175, 60], [160, 78], [-170, 78], [-182, 55]], PAL.white, { seed, depth: 2 });            // sole
  piece(c, [[-165, 34], [-150, -60], [-90, -80], [-40, -40], [40, -10], [120, 0], [160, 30]], color, { seed: seed + 1, depth: 1.5, torn: 3 });
  for (let i = 0; i < 4; i++) { c.save(); c.translate(-70 + i * 32, -50 + i * 12); c.rotate(0.4); piece(c, P.rect(46, 9), PAL.white, { seed: seed + 3 + i, depth: 0.5, amp: 0.4 }); c.restore(); }
}
function mug(c, seed) {
  const ring = []; for (let i = 0; i <= 16; i++) { const a = -Math.PI / 2 + (i / 16) * Math.PI; ring.push([100 + Math.cos(a) * 62, Math.sin(a) * 62]); }
  for (let i = 16; i >= 0; i--) { const a = -Math.PI / 2 + (i / 16) * Math.PI; ring.push([100 + Math.cos(a) * 34, Math.sin(a) * 34]); }
  piece(c, ring, PAL.coral, { seed: seed + 5, depth: 1.5 });
  piece(c, P.rrect(200, 220, 26), PAL.coral, { seed, depth: 2, torn: 4 });
  c.save(); c.translate(0, -112); piece(c, P.ellipse(96, 16), '#6b3e26', { seed: seed + 1, depth: 0.3 }); c.restore();
}
function steam(c, t, seed) {
  for (let i = 0; i < 3; i++) {
    const ph = (Math.floor(t * STOP) / STOP) * 1.4 + i;
    c.save(); c.translate(-50 + i * 50, -170 - (ph % 1) * 40); c.globalAlpha *= 1 - (ph % 1);
    piece(c, [[-8, 0], [8, -20], [-4, -50], [10, -70], [0, -72], [-12, -48], [-2, -22], [-14, -2]], PAL.white, { seed: seed + i, depth: 0.6 });
    c.restore();
  }
}
function book(c, color, seed, open = true) {
  if (open) {
    piece(c, [[-200, -20], [0, 10], [0, 150], [-200, 120]], color, { seed, depth: 2 });
    piece(c, [[200, -20], [0, 10], [0, 150], [200, 120]], color, { seed: seed + 1, depth: 2 });
    piece(c, [[-185, -40], [-4, -8], [-4, 132], [-185, 100]], PAL.white, { seed: seed + 2, depth: 1 });
    piece(c, [[185, -40], [4, -8], [4, 132], [185, 100]], PAL.white, { seed: seed + 3, depth: 1 });
    c.strokeStyle = 'rgba(34,34,59,0.35)'; c.lineWidth = 4;
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-160, -6 + i * 26); c.lineTo(-30, 18 + i * 26); c.stroke(); c.beginPath(); c.moveTo(30, 18 + i * 26); c.lineTo(160, -6 + i * 26); c.stroke(); }
  } else {
    piece(c, P.rrect(220, 60, 8), color, { seed, depth: 2, torn: 3 });
    c.save(); c.translate(0, 26); piece(c, P.rect(200, 14), PAL.white, { seed: seed + 1, depth: 0.3, amp: 0.4 }); c.restore();
  }
}
function arrow(c, len, color, seed) {
  piece(c, [[0, -14], [len - 40, -14], [len - 40, -36], [len, 0], [len - 40, 36], [len - 40, 14], [0, 14]], color, { seed, depth: 1.5 });
}
function gauge(c, t, at, val) {
  const segs = [['SMALL', '#e9c46a'], ['MEDIUM', '#f4a261'], ['LARGE', '#e76f51']];
  segs.forEach(([lab, col], i) => {
    const a0 = Math.PI + (i / 3) * Math.PI, a1 = Math.PI + ((i + 1) / 3) * Math.PI, pts = [];
    for (let k = 0; k <= 10; k++) { const a = lerp(a0, a1, k / 10); pts.push([Math.cos(a) * 260, Math.sin(a) * 260]); }
    for (let k = 10; k >= 0; k--) { const a = lerp(a0, a1, k / 10); pts.push([Math.cos(a) * 150, Math.sin(a) * 150]); }
    piece(c, pts, col, { seed: 140 + i, depth: 1.5 });
    const am = (a0 + a1) / 2; c.save(); c.translate(Math.cos(am) * 205, Math.sin(am) * 205); c.rotate(am + Math.PI / 2);
    c.font = `400 26px ${FONTS.block}`; c.fillStyle = PAL.ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(lab, 0, 0); c.restore();
  });
  const k = ease.out(clamp((stopT(t) - at) / 0.8)), wob = k < 1 ? 0 : Math.sin(stopT(t) * 9) * 0.02;
  const ang = Math.PI + lerp(0.05, val, k) * Math.PI + wob;
  c.save(); c.rotate(ang); piece(c, [[0, -12], [230, -3], [230, 3], [0, 12]], PAL.ink, { seed: 150, depth: 2 }); c.restore();
  piece(c, P.circle(26), PAL.ink, { seed: 151, depth: 2 });
}
function bed(c) {
  piece(c, P.rrect(80, 330, 16).map(([x, y]) => [x - 330, y - 40]), '#8d6e63', { seed: 160, depth: 2 });           // headboard
  piece(c, P.rrect(640, 110, 18).map(([x, y]) => [x, y + 60]), PAL.white, { seed: 161, depth: 2 });                // mattress
  piece(c, P.rrect(400, 130, 30).map(([x, y]) => [x + 110, y + 20]), PAL.navy, { seed: 162, depth: 2.4, torn: 4 }); // blanket
  piece(c, P.ellipse(110, 52).map(([x, y]) => [x - 200, y - 10]), PAL.white, { seed: 163, depth: 2.6, torn: 4 });  // pillow
  piece(c, P.rect(26, 120).map(([x, y]) => [x - 290, y + 160]), '#8d6e63', { seed: 164, depth: 1 });
  piece(c, P.rect(26, 120).map(([x, y]) => [x + 290, y + 160]), '#8d6e63', { seed: 165, depth: 1 });
}
function door(c) {
  piece(c, P.rect(300, 600), '#a0522d', { seed: 170, depth: 1.5, torn: 5 });
  piece(c, P.rect(230, 230).map(([x, y]) => [x, y - 140]), '#b5653a', { seed: 171, depth: 0.6 });
  piece(c, P.rect(230, 230).map(([x, y]) => [x, y + 140]), '#b5653a', { seed: 172, depth: 0.6 });
  piece(c, P.circle(18).map(([x, y]) => [x + 110, y]), PAL.mustard, { seed: 173, depth: 1.5 });
}
function tag(c, txt, seed) { piece(c, P.circle(46), PAL.red, { seed, depth: 2.4, torn: 4 }); c.font = `400 56px ${FONTS.block}`; c.fillStyle = PAL.white; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, 0, 4); }
function brain(c, t) {
  const pts = []; for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU; const r = 120 + 14 * Math.sin(a * 7) + 6 * Math.sin(a * 13); pts.push([Math.cos(a) * r * 1.25, Math.sin(a) * r]); }
  piece(c, pts, PAL.pink, { seed: 180, depth: 2, torn: 4 });
  c.strokeStyle = 'rgba(160,60,90,0.6)'; c.lineWidth = 6; c.lineCap = 'round';
  [[-80, -40, -20, 10], [10, -60, 70, -20], [-60, 40, 20, 50], [40, 20, 100, 40]].forEach(([a, b, d, e]) => { c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo((a + d) / 2, b - 30, d, e); c.stroke(); });
  const f = Math.floor(t * STOP / 4) % 3;
  ['z', 'z', 'Z'].forEach((z, i) => { if (i <= f) hand(c, z, 150 + i * 40, -110 - i * 45, { size: 50 + i * 16, font: FONTS.block, color: PAL.ink }); });
}
function tick(c, seed) { piece(c, [[-34, 0], [-14, -18], [0, -4], [34, -40], [50, -24], [0, 26]], '#2d6a4f', { seed, depth: 1.2 }); }
function cross(c, color, seed) {
  c.save(); c.rotate(0.785); piece(c, P.rect(16, 76), color, { seed, depth: 1.2 }); c.restore();
  c.save(); c.rotate(-0.785); piece(c, P.rect(16, 76), color, { seed: seed + 1, depth: 1.2 }); c.restore();
}
function moon(c) {
  const pts = [];
  for (let i = 0; i <= 24; i++) { const a = Math.PI / 2 + (i / 24) * Math.PI; pts.push([Math.cos(a) * 90, Math.sin(a) * 90]); }
  for (let i = 24; i >= 0; i--) { const a = Math.PI / 2 + (i / 24) * Math.PI; pts.push([Math.cos(a) * 62 + 28, Math.sin(a) * 78]); }
  piece(c, pts, PAL.mustard, { seed: 190, depth: 2, torn: 4 });
}

// ---------------------------------------------------------------- scenes

CRKIT.scenes.hook = {
  prep(sc) { Object.assign(sc.T, { more: cue('more willpower'), better: cue('better system'), four: cue('Four steps'), save: cue('Save this') }); },
  sfx(sc, S) { const T = sc.T; [0.25, 0.45, 0.65, 0.85, 1.05].forEach((x) => S('slap', x, { gain: -14 })); S('rip', T.more + 0.5, { gain: -10 }); S('zip', T.better, { gain: -12 }); [0, 1, 2, 3].forEach((i) => S('slap', T.four + i * 0.12, { gain: -12 })); S('stamp', T.save + 0.1, { gain: -9 }); },
  review: (sc) => [0.6, sc.T.more + 0.9, sc.T.better + 0.6, sc.T.save + 0.5],
  draw(c, sc, t) {
    const T = sc.T, ts = stopT(t);
    const lvl = 5 - Math.floor(clamp((ts - 0.2) / 0.22, 0, 5));
    const bOut = gone(t, T.better - 0.1);
    if (bOut > 0) {
      place(c, 540, 1080, -0.05, 1.05 * bOut, 1, t, (c) => battery(c, lvl, t));
      place(c, 540, 470, 0.04, popk(t, 0.05) * bOut, 2, t, (c) => strip(c, 'MORE', { size: 96, bg: PAL.white, depth: 2 }));
      place(c, 540, 620, -0.03, popk(t, 0.2) * bOut, 3, t, (c) => strip(c, 'WILLPOWER?', { size: 92, bg: PAL.ink, fg: PAL.white, depth: 2 }));
      if (A(t, T.more + 0.5)) place(c, 540, 550, 0, 4.4 * popk(t, T.more + 0.5) * bOut, 6, t, (c) => cross(c, PAL.red, 7));
    }
    const g = popk(t, T.better - 0.05) * gone(t, T.four - 0.1);
    if (g > 0) {
      const ang = ts * 1.6;
      place(c, 430, 1000, ang, g * 1.3, 10, t, (c) => gear(c, 190, PAL.teal, 11));
      place(c, 770, 770, -ang * 1.4 + 0.2, g * 1.3, 12, t, (c) => gear(c, 130, PAL.coral, 13));
      place(c, 790, 1270, -ang * 1.3, g * 1.3, 14, t, (c) => gear(c, 120, PAL.navy, 15));
      place(c, 540, 470, 0.02, popk(t, T.better + 0.15), 16, t, (c) => strip(c, 'BETTER SYSTEM', { size: 76, bg: PAL.white, depth: 2 }));
    }
    if (A(t, T.four - 0.1)) {
      const labels = [['SHRINK', PAL.coral], ['STACK', PAL.teal], ['SEE', PAL.lav], ['TWICE', PAL.green]];
      labels.forEach(([lab, col], i) => {
        const k = popk(t, T.four + i * 0.12);
        place(c, 220 + i * 215, 1000 + Math.abs(i - 1.5) * 50, (i - 1.5) * 0.12, k * 1.1, 20 + i, t, (c) => card(c, i + 1, lab, col, 30 + i * 4));
      });
      place(c, 540, 520, -0.03, popk(t, T.four), 25, t, (c) => strip(c, '4 STEPS', { size: 110, bg: PAL.ink, fg: PAL.white, depth: 2.5, torn: 6 }));
    }
    if (A(t, T.save)) place(c, 880, 1340, 0.12, popk(t, T.save, 0.4) * 1.2, 26, t, bookmark);
  },
};

CRKIT.scenes.shrink = {
  prep(sc) { Object.assign(sc.T, { step: cue('Step one'), small: cue('so small'), two: cue('two minutes'), run: cue('run five'), shoes: cue('put on your shoes'), start: cue('Starting') }); },
  sfx(sc, S) { const T = sc.T; S('slap', T.step + 0.1, { gain: -12 }); S('slap', T.run, { gain: -12 }); S('whooshDown', T.run + 0.9, { gain: -14 }); S('pin', T.two, { gain: -12 }); S('slap', T.shoes, { gain: -11 }); S('marker', T.start, { dur: 0.8, gain: -14 }); },
  review: (sc) => [sc.T.step + 0.8, sc.T.two + 0.5, sc.T.run + 0.4, sc.T.shoes + 0.6, sc.T.start + 0.6],
  draw(c, sc, t) {
    const T = sc.T, ts = stopT(t);
    badge(c, t, 1, 'SHRINK IT', T.step + 0.05, PAL.coral);
    // the big goal shrinks away
    const shrink = lerp(1, 0.3, ease.inOut(clamp((ts - (T.run + 0.5)) / 0.6))), out = gone(t, T.shoes - 0.2);
    if (A(t, T.run - 0.1) && out > 0) {
      place(c, 540, 950, -0.04, 1.3 * popk(t, T.run - 0.1) * shrink * out, 40, t, (c) => {
        piece(c, P.rect(600, 460), PAL.white, { seed: 41, depth: 2.5, torn: 6 });
        c.save(); c.translate(-140, -150); runner(c, PAL.coral); c.restore();
        c.font = `400 120px ${FONTS.block}`; c.fillStyle = PAL.ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('RUN', 120, -40); c.fillText('5K', 120, 90);
      });
    }
    // two-minute clock
    if (A(t, T.two - 0.1)) place(c, 540, 950, 0.06, 1.7 * popk(t, T.two - 0.1) * gone(t, T.run - 0.15), 42, t, (c) => clock(c, t, T.two, PAL.teal));
    // just the shoes
    if (A(t, T.shoes - 0.1)) {
      place(c, 540, 980, -0.05, popk(t, T.shoes - 0.1) * 2.0, 43, t, (c) => shoe(c, PAL.coral, 44));
      hand(c, 'just this!', 600, 700, { size: 96, rot: -0.08, color: PAL.ink });
      if (A(t, T.start - 0.1)) place(c, 540, 1330, 0.03, popk(t, T.start - 0.1), 45, t, (c) => {
        piece(c, P.rect(560, 150), PAL.mustard, { seed: 46, depth: 2 });
        hand(c, 'starting = the hard part', 0, 4, { size: 54, font: FONTS.note });
      });
    }
  },
};

CRKIT.scenes.stack = {
  prep(sc) { Object.assign(sc.T, { step: cue('Step two'), attach: cue('Attach'), after: cue('After I pour'), read: cue("I'll read"), across: cue('Across'), studies: cue('ninety-four'), medium: cue('medium-to-large'), follow: cue('following through') }); },
  sfx(sc, S) { const T = sc.T; S('slap', T.step + 0.1, { gain: -12 }); S('slap', T.attach, { gain: -12 }); S('zip', T.attach + 0.4, { gain: -12 }); S('marker', T.after, { dur: 1.9, gain: -15 }); S('type', T.studies - 0.2, { dur: 1.0, gain: -16 }); S('pin', T.medium + 0.8, { gain: -11 }); },
  review: (sc) => [sc.T.attach + 0.9, sc.T.read + 0.5, sc.T.studies + 0.7, sc.T.follow],
  draw(c, sc, t) {
    const T = sc.T, ts = stopT(t);
    badge(c, t, 2, 'STACK IT', T.step + 0.05, PAL.teal);
    const chainOut = gone(t, T.across - 0.1);
    if (A(t, T.attach - 0.1) && chainOut > 0) {
      place(c, 260, 780, -0.04, 1.2 * popk(t, T.attach - 0.1) * chainOut, 60, t, (c) => { mug(c, 61); steam(c, t, 66); });
      place(c, 450, 780, 0, popk(t, T.attach + 0.3) * chainOut, 62, t, (c) => arrow(c, 170, PAL.ink, 63));
      place(c, 830, 790, 0.05, popk(t, T.attach + 0.55) * chainOut * 0.95, 64, t, (c) => book(c, PAL.navy, 65));
      if (A(t, T.after - 0.15)) place(c, 540, 1200, -0.02, popk(t, T.after - 0.15) * chainOut, 67, t, (c) => {
        piece(c, P.rect(860, 300), PAL.white, { seed: 68, depth: 2.2, torn: 5 });
        c.font = `400 44px ${FONTS.block}`; c.fillStyle = PAL.ink; c.textAlign = 'left'; c.textBaseline = 'middle';
        c.fillText('AFTER I', -390, -70); c.fillText('I WILL', -390, 60);
        const k1 = clamp((ts - T.after) / 0.9), k2 = clamp((ts - T.read) / 0.7);
        const s1 = 'pour my coffee', s2 = 'read one page';
        hand(c, s1.slice(0, Math.round(s1.length * k1)), -170, -70, { size: 64, align: 'left', color: PAL.coral });
        hand(c, s2.slice(0, Math.round(s2.length * k2)), -170, 60, { size: 64, align: 'left', color: PAL.teal });
        c.strokeStyle = 'rgba(34,34,59,0.35)'; c.lineWidth = 3; c.beginPath(); c.moveTo(-180, -30); c.lineTo(400, -30); c.moveTo(-180, 100); c.lineTo(400, 100); c.stroke();
      });
    }
    if (A(t, T.across - 0.1)) {
      // a stack of 94 studies
      const n = Math.round(94 * clamp((ts - T.studies + 0.1) / 0.9));
      place(c, 270, 1050, 0, popk(t, T.across - 0.1), 70, t, (c) => {
        for (let i = 0; i < Math.ceil(n / 4); i++) { c.save(); c.translate(((i * 37) % 7) - 3, -i * 14); piece(c, P.rect(260, 26), i % 2 ? PAL.white : '#f1e9d8', { seed: 200 + i, depth: 0.6, amp: 1 }); c.restore(); }
      });
      place(c, 270, 1180, 0.04, popk(t, T.studies), 71, t, (c) => strip(c, `${n} STUDIES`, { size: 52, bg: PAL.ink, fg: PAL.white, depth: 2 }));
      if (A(t, T.medium - 0.3)) {
        place(c, 740, 1000, 0, 1.15 * popk(t, T.medium - 0.3), 72, t, (c) => gauge(c, t, T.medium, 0.68));
        place(c, 740, 1120, -0.03, popk(t, T.medium + 0.5), 73, t, (c) => strip(c, 'MEDIUM-TO-LARGE', { size: 40, bg: PAL.coral, fg: PAL.white, depth: 2 }));
        hand(c, 'Gollwitzer & Sheeran, 2006', 740, 1220, { size: 34, font: FONTS.note, color: 'rgba(34,34,59,0.6)' });
      }
      hand(c, 'if-then plans', 540, 560, { size: 84, rot: -0.03 });
    }
  },
};

CRKIT.scenes.obvious = {
  prep(sc) { Object.assign(sc.T, { step: cue('Step three'), book: cue('book on your pillow'), pillow: cue('pillow'), shoes: cue('The shoes'), door: cue('door'), room: cue('room remind'), memory: cue('memory') }); },
  sfx(sc, S) { const T = sc.T; S('slap', T.step + 0.1, { gain: -12 }); S('slap', T.pillow, { gain: -10 }); S('slap', T.door, { gain: -11 }); S('pin', T.room + 0.1, { gain: -12 }); S('pin', T.room + 0.35, { gain: -13 }); },
  review: (sc) => [sc.T.pillow + 0.5, sc.T.door + 0.5, sc.T.room + 0.6, sc.T.memory + 0.6],
  draw(c, sc, t) {
    const T = sc.T, ts = stopT(t);
    badge(c, t, 3, 'MAKE IT OBVIOUS', T.step + 0.05, PAL.lav);
    place(c, 400, 1080, 0, popk(t, T.step + 0.3) * 0.95, 80, t, bed);
    if (A(t, T.book - 0.1)) {  // the book drops onto the pillow
      const k = ease.in(clamp((ts - T.book) / 0.5)), y = lerp(560, 1010, k);
      place(c, 230, y, lerp(-0.5, -0.08, k), 0.75, 81, t, (c) => book(c, PAL.coral, 82, false));
    }
    if (A(t, T.shoes - 0.15)) {
      place(c, 900, 940, 0, popk(t, T.shoes - 0.15) * 0.8, 83, t, door);
      const k = ease.out(clamp((ts - T.shoes) / 0.5));
      place(c, lerp(1250, 830, k), 1230, 0, 0.42, 84, t, (c) => shoe(c, PAL.teal, 85));
      place(c, lerp(1320, 900, k), 1250, 0, 0.42, 86, t, (c) => shoe(c, PAL.teal, 87));
    }
    if (A(t, T.room)) { place(c, 320, 870, 0, popk(t, T.room), 88, t, (c) => tag(c, '!', 89)); place(c, 980, 1110, 0, popk(t, T.room + 0.25), 90, t, (c) => tag(c, '!', 91)); }
    if (A(t, T.memory - 0.1)) place(c, 540, 640, 0.03, popk(t, T.memory - 0.1) * 1.1, 92, t, (c) => brain(c, t));
  },
};

CRKIT.scenes.twice = {
  prep(sc) { Object.assign(sc.T, { step: cue('Step four'), once: cue('Missing once'), fine: cue('fine'), study: cue('In one study'), but: cue('But miss twice'), twice2: cue('twice#2'), quit: cue('quitting') }); },
  sfx(sc, S) {
    const T = sc.T; S('slap', T.step + 0.1, { gain: -12 });
    for (let i = 0; i < 4; i++) S('stamp', T.step + 0.7 + i * 0.25, { gain: -17 });
    S('stamp', T.fine - 0.3, { gain: -14 });
    for (let i = 0; i < 3; i++) S('stamp', T.fine + 0.4 + i * 0.25, { gain: -17 });
    for (let i = 0; i < 2; i++) S('stamp', T.study + 0.5 + i * 0.35, { gain: -17 });
    S('stamp', T.twice2 - 0.3, { gain: -11 }); S('stamp', T.twice2 + 0.1, { gain: -10 }); S('rip', T.quit - 0.1, { gain: -9 });
  },
  review: (sc) => [sc.T.once + 0.3, sc.T.study + 0.9, sc.T.twice2 + 0.4, sc.T.quit + 0.5],
  draw(c, sc, t) {
    const T = sc.T, ts = stopT(t);
    badge(c, t, 4, 'NEVER MISS TWICE', T.step + 0.05, PAL.green);
    const cal = popk(t, T.step + 0.3);
    if (cal <= 0) return;
    const tear = ease.in(clamp((ts - T.quit) / 0.4));
    place(c, 540, 1020, -0.02, cal * 1.08, 100, t, (c) => {
      piece(c, P.rect(860, 640), PAL.white, { seed: 101, depth: 2, torn: 6 });
      c.save(); c.translate(0, -280); piece(c, P.rect(860, 90), PAL.red, { seed: 102, depth: 0.5 }); c.restore();
      c.font = `400 44px ${FONTS.block}`; c.fillStyle = PAL.white; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('MY HABIT', 0, -276);
      // 21 days: stamps appear over time; day 8 = one miss (fine); days 15 + 16 = two misses
      const marks = [];
      for (let d = 0; d < 21; d++) {
        let at, kind = 'tick';
        if (d < 4) at = T.step + 0.7 + d * 0.25;
        else if (d === 4) { at = T.fine - 0.3; kind = 'miss'; }
        else if (d < 8) at = T.fine + 0.4 + (d - 5) * 0.25;
        else if (d < 10) at = T.study + 0.5 + (d - 8) * 0.35;
        else if (d === 10) { at = T.twice2 - 0.3; kind = 'bad'; }
        else if (d === 11) { at = T.twice2 + 0.1; kind = 'bad'; }
        else continue;
        marks.push({ d, at, kind });
      }
      for (let d = 0; d < 21; d++) {
        const x = -360 + (d % 7) * 120, y = -150 + Math.floor(d / 7) * 140;
        c.save(); c.translate(x, y); piece(c, P.rect(100, 110), '#f1e9d8', { seed: 110 + d, depth: 0.4, amp: 0.8 });
        c.font = `400 22px ${FONTS.note}`; c.fillStyle = 'rgba(34,34,59,0.5)'; c.textAlign = 'left'; c.fillText(String(d + 1), -42, -36); c.restore();
      }
      for (const m of marks) {
        const k = popk(t, m.at, 0.2); if (k <= 0) continue;
        const x = -360 + (m.d % 7) * 120, y = -150 + Math.floor(m.d / 7) * 140;
        c.save(); c.translate(x, y + 6); c.scale(k, k);
        if (m.kind === 'tick') tick(c, 130 + m.d); else cross(c, m.kind === 'bad' ? PAL.red : '#9e9e9e', 160 + m.d * 2);
        c.restore();
      }
    });
    if (A(t, T.fine)) hand(c, '1 miss = fine', 300, 620, { size: 60, rot: -0.05, color: '#6b6b6b' });
    if (A(t, T.study + 0.4)) hand(c, 'Lally et al., 2009', 540, 1390, { size: 36, font: FONTS.note, color: 'rgba(34,34,59,0.6)' });
    if (A(t, T.twice2 + 0.2)) hand(c, '2 in a row?', 790, 620, { size: 64, rot: 0.05, color: PAL.red });
    if (A(t, T.quit - 0.15)) place(c, 540, 1000, -0.18 - tear * 0.0, 1.2 * popk(t, T.quit - 0.15, 0.3), 140, t, (c) => {
      piece(c, P.rect(640, 170), PAL.red, { seed: 141, depth: 3, torn: 7 });
      c.font = `400 50px ${FONTS.block}`; c.fillStyle = PAL.white; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('NEW HABIT:', 0, -32); c.fillText('QUITTING', 0, 34);
    });
  },
};

CRKIT.scenes.recap = {
  prep(sc) { Object.assign(sc.T, { s1: cue('Shrink it#2'), s2: cue('Stack it#2'), s3: cue('See it'), s4: cue('Never miss twice#2'), which: cue('which one'), tonight: cue('tonight') }); },
  sfx(sc, S) { const T = sc.T; [T.s1, T.s2, T.s3, T.s4].forEach((x) => S('slap', x, { gain: -10 })); S('pin', T.tonight, { gain: -10 }); },
  review: (sc) => [sc.T.s4 + 0.5, sc.T.tonight + 0.6],
  draw(c, sc, t) {
    const T = sc.T, ts = stopT(t);
    const items = [['SHRINK IT', PAL.coral, T.s1], ['STACK IT', PAL.teal, T.s2], ['SEE IT', PAL.lav, T.s3], ['NEVER MISS TWICE', PAL.green, T.s4]];
    items.forEach(([lab, col, at], i) => {
      const wig = A(t, T.which) ? Math.sin(ts * 6 + i) * 0.03 : 0;
      place(c, 540, 470 + i * 200, (i % 2 ? 0.03 : -0.03) + wig, popk(t, at - 0.05), 400 + i, t, (c) => {
        piece(c, P.circle(62).map(([x, y]) => [x - 330, y]), col, { seed: 410 + i, depth: 2 });
        c.font = `400 64px ${FONTS.block}`; c.fillStyle = PAL.white; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(i + 1), -330, 4);
        c.save(); c.translate(70, 0); strip(c, lab, { size: 60, bg: PAL.white, depth: 2, seed: 420 + i }); c.restore();
      });
    });
    if (A(t, T.which - 0.1)) {
      place(c, 280, 1330, 0.1, 1.3 * popk(t, T.which - 0.1), 430, t, moon);
      hand(c, 'which one', 640, 1280, { size: 96, rot: -0.04 });
      hand(c, 'tonight?', 670, 1410, { size: 130, rot: -0.04, color: PAL.coral });
    }
  },
};
