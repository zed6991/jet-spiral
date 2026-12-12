// "Your Onion Makes You Cry On Purpose" (shorts/onion-tears): paper-craft stop-motion.
// hook (a sly paper onion, IT'S A TRAP) -> cells (two chemicals kept apart) -> knife (slice, mix, gas puffs)
// -> sting (gas drifts up into a big paper eye, it goes red) -> tears (eye floods) -> animals (a bunny takes a bite, flees)
// -> tip (chilled onion, snowflakes, fewer wisps) -> end (back to the sly onion)
'use strict';

const onBack = (k) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };
const onPop = (t, at, dur = 0.33) => { const k = clamp((stopT(t) - at) / dur); return k <= 0 ? 0 : k >= 1 ? 1 : onBack(k); };
const ON = { purple: '#8e5a9b', purpleS: '#6d3f7a', skin: '#d9a066', gas: '#c9d86b', a: '#7b5ea7', b: '#57a773' };

function onStrip(c, t, at, x, y, str, o = {}) {
  const k = onPop(t, at); if (k <= 0) return;
  place(c, x, y, o.rot ?? -0.03, k, strSeed(str), t, (c) => strip(c, str, { size: o.size || 72, bg: o.bg || PAL.ink, fg: o.fg || PAL.white, depth: 2, torn: o.torn }));
}
// the onion: bulb + tip + root hairs + layer lines; o.face: 'sly' | 'cut' | null
function onOnion(c, t, o = {}) {
  piece(c, [[-30, -250], [30, -250], [70, -150], [-70, -150]], ON.purpleS, { seed: 11, depth: 2 });
  piece(c, P.ellipse(230, 210).map(([x, y]) => [x, y + 10]), ON.purple, { seed: 12, depth: 2.5, torn: 6 });
  for (let i = 0; i < 6; i++) { c.save(); c.translate(-40 + i * 16, 210); c.rotate(-0.4 + i * 0.16); piece(c, P.rect(6, 50).map(([x, y]) => [x, y + 25]), PAL.kraft, { seed: 13 + i, depth: 0.6, amp: 0.4 }); c.restore(); }
  c.strokeStyle = 'rgba(255,255,255,0.28)'; c.lineWidth = 6; c.lineCap = 'round';
  for (const k of [0.45, 0.75]) { c.beginPath(); c.ellipse(0, 10, 230 * k, 210, 0, -1.3, 1.3); c.stroke(); c.beginPath(); c.ellipse(0, 10, 230 * k, 210, 0, Math.PI - 1.3, Math.PI + 1.3); c.stroke(); }
  if (o.face) {
    c.fillStyle = PAL.ink; c.strokeStyle = PAL.ink; c.lineWidth = 10;
    if (o.face === 'sly') {
      for (const s of [-1, 1]) { c.save(); c.translate(s * 70, -10); piece(c, P.ellipse(34, 26), PAL.white, { seed: 20 + s, depth: 0.5 }); piece(c, P.circle(14).map(([x, y]) => [x + 10, y + 4]), PAL.ink, { seed: 22 + s, depth: 0.2 }); c.restore(); }
      c.beginPath(); c.moveTo(-110, -52); c.lineTo(-36, -36); c.moveTo(110, -52); c.lineTo(36, -36); c.stroke();
      c.beginPath(); c.arc(10, 60, 56, 0.15 * Math.PI, 0.75 * Math.PI); c.stroke();
    }
  }
}
// a big paper eye; red 0-1, tear 0-1 (flood), squint 0-1
function onEye(c, t, o = {}) {
  const sq = o.squint || 0, h = lerp(130, 60, sq);
  piece(c, [[-260, 0], [-130, -h], [0, -h * 1.2], [130, -h], [260, 0], [130, h], [0, h * 1.2], [-130, h]], o.red ? `rgb(255,${Math.round(lerp(255, 190, o.red))},${Math.round(lerp(255, 190, o.red))})` : PAL.white, { seed: 31, depth: 2, torn: 5 });
  if (o.red) { c.strokeStyle = `rgba(214,40,40,${o.red})`; c.lineWidth = 5; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; c.beginPath(); c.moveTo(Math.cos(a) * 240 * 0.9, Math.sin(a) * 50); c.lineTo(Math.cos(a) * 150, Math.sin(a) * 30 + 10); c.lineTo(Math.cos(a) * 110, Math.sin(a) * 20); c.stroke(); } }
  const ir = Math.min(100, h * 0.95);
  piece(c, P.circle(ir), PAL.teal, { seed: 32, depth: 0.6 }); piece(c, P.circle(ir * 0.5), PAL.ink, { seed: 33, depth: 0.3 }); piece(c, P.circle(ir * 0.16).map(([x, y]) => [x - ir * 0.3, y - ir * 0.3]), PAL.white, { seed: 34, depth: 0.2 });
  piece(c, [[-280, -h - 10], [0, -h * 1.35 - 20], [280, -h - 10], [270, -h + 5], [0, -h * 1.2 - 4], [-270, -h + 5]], PAL.peach, { seed: 35, depth: 2.4 });
  if (o.tear) {
    const f = Math.floor(t * STOP);
    for (let i = 0; i < 7; i++) { const ph = ((f / STOP) * 1.6 + i / 7) % 1; c.save(); c.translate(-220 + i * 70 + Math.sin(i) * 20, h + 30 + ph * 520 * o.tear); c.globalAlpha *= 1 - ph * 0.6; piece(c, [[0, -34], [20, 0], [14, 18], [0, 24], [-14, 18], [-20, 0]], PAL.sky, { seed: 40 + i, depth: 1 }); c.restore(); }
  }
}
function onCell(c, x, y, w, h, t, o = {}) {   // a plant cell with two compartments
  c.save(); c.translate(x, y);
  piece(c, P.rrect(w, h, 26), '#efe3f4', { seed: o.seed || 50, depth: 1.5, torn: 4 });
  const mix = o.mix || 0, f = Math.floor(t * STOP);
  if (mix < 0.5) piece(c, P.rect(14, h - 30), ON.purpleS, { seed: (o.seed || 50) + 1, depth: 0.8, amp: 0.6 });
  for (let i = 0; i < 10; i++) for (const side of [0, 1]) {
    const hx = (hash(i * 3.1 + side * 9 + (o.seed || 0)) - 0.5), hy = (hash(i * 5.3 + side * 4 + (o.seed || 0)) - 0.5);
    const home = [(side ? 1 : -1) * w * 0.25 + hx * w * 0.35, hy * (h - 50)];
    const wander = [Math.sin(f * 0.7 + i * 2 + side) * w * 0.4, Math.cos(f * 0.5 + i * 3) * (h - 60) * 0.45];
    const px0 = lerp(home[0], wander[0], mix), py0 = lerp(home[1], wander[1], mix);
    piece(c, P.circle(o.r || 12).map(([a, b]) => [a + px0, b + py0]), side ? ON.b : ON.a, { seed: 60 + i + side * 20, depth: 0.5, amp: 0.5 });
  }
  c.restore();
}
function onKnife(c, x, y, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot);
  piece(c, [[-30, 0], [420, 0], [470, 40], [-30, 70]], '#c7ccd6', { seed: 70, depth: 2.6 });
  piece(c, [[-30, 6], [400, 6], [430, 22], [-30, 22]], '#e9ecf2', { seed: 71, depth: 0.2, amp: 0.4 });
  piece(c, P.rrect(220, 74, 18).map(([a, b]) => [a - 140, b + 34]), '#5b3a29', { seed: 72, depth: 2.6 });
  c.restore();
}
function onGas(c, t, x, y, n, k, seed = 0) {   // rising wisps of gas; k = 0-1 amount
  const f = Math.floor(t * STOP);
  for (let i = 0; i < n; i++) {
    const ph = ((f / STOP) * 0.5 + i / n + seed) % 1;
    c.save(); c.translate(x + Math.sin(i * 2.3 + ph * 6) * 70, y - ph * 600); c.globalAlpha *= k * (1 - ph) * 0.9;
    piece(c, P.circle(30 + ph * 50), ON.gas, { seed: 80 + i, depth: 0.6, amp: 3 }); c.restore();
  }
}
function onBunny(c, t, mood) {
  piece(c, P.ellipse(110, 80).map(([x, y]) => [x + 40, y + 60]), PAL.white, { seed: 90, depth: 2 });
  for (const s of [-1, 1]) { c.save(); c.translate(-40 + s * 26, -120); c.rotate(s * 0.15 - (mood === 'run' ? 0.5 : 0)); piece(c, P.ellipse(22, 80), PAL.white, { seed: 91 + s, depth: 2 }); piece(c, P.ellipse(10, 56), PAL.pink, { seed: 93 + s, depth: 0.4 }); c.restore(); }
  piece(c, P.circle(70).map(([x, y]) => [x - 40, y - 20]), PAL.white, { seed: 95, depth: 2.2, torn: 3 });
  c.fillStyle = PAL.ink; c.strokeStyle = PAL.ink; c.lineWidth = 7; c.lineCap = 'round';
  if (mood === 'eat') { c.beginPath(); c.arc(-70, -32, 9, 0, TAU); c.fill(); c.beginPath(); c.arc(-14, -32, 9, 0, TAU); c.fill(); }
  else { c.beginPath(); c.moveTo(-84, -40); c.lineTo(-58, -26); c.moveTo(-84, -26); c.lineTo(-58, -40); c.moveTo(-28, -40); c.lineTo(-2, -26); c.moveTo(-28, -26); c.lineTo(-2, -40); c.stroke();
    for (const s of [-70, -14]) { const ph = (Math.floor(t * STOP) / STOP * 2) % 1; piece(c, [[0, -14], [10, 0], [0, 8], [-10, 0]].map(([x, y]) => [x + s, y - 6 + ph * 60]), PAL.sky, { seed: 96, depth: 0.5 }); } }
  piece(c, P.circle(8).map(([x, y]) => [x - 40, y + 4]), PAL.pink, { seed: 97, depth: 0.3 });
}
function onFlake(c, x, y, r, seed) { for (let i = 0; i < 3; i++) { c.save(); c.translate(x, y); c.rotate(i * Math.PI / 3); piece(c, P.rect(r * 2, r * 0.22), PAL.white, { seed: seed + i, depth: 1, amp: 0.3 }); c.restore(); } }

// ---------------------------------------------------------------- scenes

function onHookFrame(c, t, T, title) {
  const k = onPop(t, T.at0 ?? 0, 0.4);
  place(c, 540, 960, Math.sin(stopT(t) * 3) * 0.03, Math.max(0.01, k) * 1.3, 1, t, (c) => onOnion(c, t, { face: 'sly' }));
  onStrip(c, t, T.t1 ?? 0, 540, 200, title[0], { size: 76, bg: PAL.white, fg: PAL.ink });
  onStrip(c, t, (T.t1 ?? 0) + 0.05, 540, 330, title[1], { size: 76, bg: PAL.white, fg: PAL.ink, rot: 0.02 });
  onStrip(c, t, T.purpose, 540, 480, 'ON PURPOSE', { size: 100, bg: PAL.red, rot: 0.03, torn: 5 });
  if (T.trap < 1e8) onStrip(c, t, T.trap, 540, 1420, "IT'S A TRAP!", { size: 80, bg: PAL.mustard, fg: PAL.ink, rot: -0.05 });
}
CRKIT.scenes.hook = {
  prep(sc) { Object.assign(sc.T, { purpose: cue('on purpose'), trap: cue('trap') }); },
  sfx(sc, S) { const T = sc.T; S('pin', 0.05, { gain: -14 }); S('stamp', T.purpose, { gain: -10 }); S('stamp', T.trap, { gain: -9 }); },
  review: (sc) => [0.1, sc.T.purpose + 0.3, sc.T.trap + 0.4],
  draw(c, sc, t) { onHookFrame(c, t, sc.T, ['YOUR ONION', 'MAKES YOU CRY']); },
};

CRKIT.scenes.cells = {
  sheet: PAL.sky,
  prep(sc) { sc.sheet = '#cfe8f0'; Object.assign(sc.T, { cell: cue('tiny cell'), two: cue('two chemicals'), apart: cue('kept apart') }); },
  sfx(sc, S) { const T = sc.T; S('pin', T.cell, { gain: -13 }); S('pin', T.two, { gain: -12 }); S('stamp', T.apart, { gain: -10 }); },
  review: (sc) => [sc.T.cell + 0.4, sc.T.two + 0.4, sc.T.apart + 0.4],
  draw(c, sc, t) {
    const T = sc.T;
    for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) { const big = r === 1 && q === 1; if (big) continue; onCell(c, 220 + q * 320, 420 + r * 330, 280, 280, t, { seed: 100 + r * 3 + q, r: 9 }); }
    const k = onPop(t, T.cell, 0.4);
    if (k > 0) place(c, 540, 820, 0, lerp(0.7, 1.55, k), 7, t, (c) => onCell(c, 0, 0, 300, 300, t, { seed: 140, r: 12 }));
    onStrip(c, t, T.at, 540, 180, 'INSIDE ONE CELL', { size: 64 });
    if (stopT(t) >= T.two) { place(c, 300, 1150, -0.05, onPop(t, T.two), 8, t, (c) => strip(c, 'A', { size: 70, bg: ON.a, fg: PAL.white })); place(c, 780, 1150, 0.05, onPop(t, T.two + 0.15), 9, t, (c) => strip(c, 'B', { size: 70, bg: ON.b, fg: PAL.white })); }
    onStrip(c, t, T.apart, 540, 1340, 'KEPT APART', { size: 84, bg: PAL.coral });
  },
};

CRKIT.scenes.knife = {
  prep(sc) { sc.sheet = '#e8d5b5'; Object.assign(sc.T, { knife: cue('knife'), mix: cue('they mix'), gas: cue('a gas') }); },
  sfx(sc, S) { const T = sc.T; S('rip', T.knife + 0.1, { gain: -9 }); S('slap', T.knife + 0.35, { gain: -10 }); S('zip', T.mix, { gain: -11 }); S('whoosh', T.gas, { gain: -10 }); S('type', T.gas, { dur: T.end - T.gas, gain: -18 }); },
  review: (sc) => [sc.T.knife + 0.5, sc.T.mix + 0.4, sc.T.gas + 0.5],
  draw(c, sc, t) {
    const T = sc.T, cut = ease.inOut(clamp((stopT(t) - T.knife) / 0.4)), mix = clamp((stopT(t) - T.mix) / 0.6);
    place(c, 540, 1100, 0, 1, 3, t, (c) => piece(c, P.rrect(900, 200, 30), '#b7854f', { seed: 150, depth: 1.5 }));
    for (let q = 0; q < 3; q++) onCell(c, 240 + q * 300, 820, 260, 260, t, { seed: 160 + q, r: 10, mix: q === 1 ? mix : mix * 0.8 });
    if (cut > 0 && cut < 1) onKnife(c, lerp(80, 120, cut), lerp(380, 830, cut), 0.04);
    else if (cut >= 1) { onKnife(c, 120, 900 - Math.min(1, (stopT(t) - T.knife - 0.4) * 2) * 520, 0.04); c.strokeStyle = PAL.ink; c.lineWidth = 8; c.setLineDash([24, 14]); c.beginPath(); c.moveTo(80, 830); c.lineTo(1000, 830); c.stroke(); c.setLineDash([]); }
    else onKnife(c, 80, 380, 0.04);
    onGas(c, t, 540, 700, 8, clamp((stopT(t) - T.gas) / 0.4));
    onStrip(c, t, T.knife, 540, 180, 'SLICE!', { size: 90, bg: PAL.red });
    onStrip(c, t, T.mix, 300, 1350, 'A + B MIX', { size: 64, bg: PAL.ink });
    onStrip(c, t, T.gas, 760, 1460, '= GAS!', { size: 80, bg: '#9aab3a', rot: 0.05 });
  },
};

CRKIT.scenes.sting = {
  prep(sc) { sc.sheet = '#f3d9c6'; Object.assign(sc.T, { eyes: cue('your eyes'), stings: cue('stings') }); },
  sfx(sc, S) { const T = sc.T; S('whoosh', T.at + 0.1, { gain: -12 }); S('buzz', T.stings, { gain: -10 }); S('stamp', T.stings + 0.2, { gain: -11 }); },
  review: (sc) => [sc.T.eyes + 0.4, sc.T.stings + 0.4],
  draw(c, sc, t) {
    const T = sc.T, red = clamp((stopT(t) - T.stings) / 0.4);
    place(c, 540, 560, 0, 1, 5, t, (c) => onEye(c, t, { red, squint: red * 0.5 }));
    onGas(c, t, 540, 1500, 9, 1, 0.3);
    if (red > 0) for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; place(c, 540 + Math.cos(a) * 340, 560 + Math.sin(a) * 220, a, onPop(t, T.stings + i * 0.04), 200 + i, t, (c) => piece(c, [[-40, -10], [40, -6], [40, 6], [-40, 10]], PAL.red, { seed: 210 + i, depth: 1.5 })); }
    onStrip(c, t, T.eyes - 0.1, 540, 1000, 'UP INTO YOUR EYES', { size: 60, bg: '#9aab3a' });
    onStrip(c, t, T.stings, 540, 1180, 'STING!', { size: 110, bg: PAL.red, torn: 6 });
  },
};

CRKIT.scenes.tears = {
  prep(sc) { sc.sheet = '#d8ecf5'; Object.assign(sc.T, { panic: cue('panic'), flood: cue('flood'), wash: cue('wash it') }); },
  sfx(sc, S) { const T = sc.T; S('buzz', T.panic, { gain: -11 }); S('riser', T.flood - 0.2, { dur: 0.5, gain: -14 }); S('whooshDown', T.flood, { gain: -10 }); S('pin', T.wash, { gain: -12 }); },
  review: (sc) => [sc.T.panic + 0.3, sc.T.flood + 0.5, sc.T.wash + 0.4],
  draw(c, sc, t) {
    const T = sc.T, fl = clamp((stopT(t) - T.flood) / 0.6), sh = stopT(t) >= T.panic && fl < 1 ? Math.sin(stopT(t) * 60) * 10 : 0;
    place(c, 540 + sh, 520, 0, 1, 6, t, (c) => onEye(c, t, { red: 1 - fl * 0.6, squint: 0.4, tear: fl }));
    onStrip(c, t, T.panic, 540, 180, 'PANIC!', { size: 96, bg: PAL.coral });
    onStrip(c, t, T.flood, 540, 1180, 'FLOOD OF TEARS', { size: 72, bg: PAL.navy });
    onStrip(c, t, T.wash, 540, 1340, 'WASH IT OUT', { size: 64, bg: PAL.white, fg: PAL.ink, rot: 0.04 });
  },
};

CRKIT.scenes.animals = {
  prep(sc) { sc.sheet = '#dbe8c8'; Object.assign(sc.T, { stop: cue('stop animals'), eat: cue('eating them') }); },
  sfx(sc, S) { const T = sc.T; S('slap', T.at + 0.3, { gain: -12 }); S('buzz', T.eat, { gain: -11 }); S('whoosh', T.eat + 0.3, { gain: -11 }); },
  review: (sc) => [sc.T.at + 0.5, sc.T.eat + 0.5],
  draw(c, sc, t) {
    const T = sc.T, run = stopT(t) >= T.eat, rx = run ? -ease.in(clamp((stopT(t) - T.eat - 0.2) / 0.6)) * 700 : 0;
    place(c, 700, 900, 0.05, 0.6, 2, t, (c) => onOnion(c, t, {}));
    place(c, 330 + rx, 960, 0, 1.2, 4, t, (c) => onBunny(c, t, run ? 'run' : 'eat'));
    onStrip(c, t, T.at, 540, 220, 'ONION DEFENCE', { size: 76, bg: PAL.purple ?? ON.purple });
    onStrip(c, t, T.stop, 540, 380, 'STOPS ANIMALS', { size: 64, bg: PAL.ink, rot: 0.03 });
    onStrip(c, t, T.eat, 640, 1340, 'NOPE!', { size: 110, bg: PAL.red, torn: 5 });
  },
};

CRKIT.scenes.tip = {
  prep(sc) { sc.sheet = '#e3eef7'; Object.assign(sc.T, { tip: cue('Tip'), chill: cue('chill'), less: cue('less gas') }); },
  sfx(sc, S) { const T = sc.T; S('pin', T.tip, { gain: -10 }); S('whoosh', T.chill, { gain: -12 }); S('stamp', T.less, { gain: -11 }); },
  review: (sc) => [sc.T.tip + 0.3, sc.T.chill + 0.4, sc.T.less + 0.4],
  draw(c, sc, t) {
    const T = sc.T, cold = stopT(t) >= T.chill;
    place(c, 540, 860, 0, 0.9, 9, t, (c) => onOnion(c, t, {}));
    if (cold) for (let i = 0; i < 9; i++) { const k = onPop(t, T.chill + i * 0.05); if (k > 0) onFlake(c, 180 + hash(i * 3) * 720, 560 + hash(i * 7) * 600, 40 * k, 300 + i * 4); }
    onGas(c, t, 540, 700, cold ? 2 : 8, cold ? 0.5 : 0.8, 0.6);
    onStrip(c, t, T.tip, 540, 200, 'PRO TIP', { size: 84, bg: PAL.mustard, fg: PAL.ink });
    onStrip(c, t, T.chill, 540, 360, 'CHILL IT FIRST', { size: 70, bg: PAL.navy });
    onStrip(c, t, T.less, 540, 1360, 'LESS GAS', { size: 80, bg: PAL.teal });
  },
};

CRKIT.scenes.end = {
  prep(sc) { Object.assign(sc.T, { at0: sc.T.at, t1: sc.T.at + 0.1, purpose: cue('on purpose#2'), trap: 1e9 }); },
  sfx(sc, S) { S('pin', sc.T.at + 0.2, { gain: -13 }); S('stamp', sc.T.purpose, { gain: -10 }); },
  review: (sc) => [sc.T.at + 0.6, sc.T.purpose + 0.4, DURATION - 0.1],
  draw(c, sc, t) { onHookFrame(c, t, sc.T, ['YOUR ONION', 'MAKES YOU CRY']); },
};
