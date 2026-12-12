// Collage kit: "Your Toilet Doesn't Push, It Sucks". Cut-outs: toilet, duck, straw, camel, lever, shake, plug, peg.
// The mechanism is a cut-paper cross-section: tank, bowl and the hump-shaped trap pipe, with blue paper water.
'use strict';

const TL = { aqua: '#4cc9f0', yellow: '#f7d046', navy: '#14213d', cream: '#f3ecdc', pink: '#ff8fb1', red: '#e63946', water: '#3a86ff', green: '#80b918', brown: '#8a5a35' };
CLKIT.accent = TL.yellow;

// ---- the cross-section
const BOWL = [[170, 690], [590, 690], [575, 820], [535, 960], [475, 1100], [405, 1185], [335, 1150], [260, 1000], [205, 850]];
const PIPE = (() => {  // centre line of the trap: out of the bowl bottom, up over the hump, down into the floor
  const key = [[405, 1185], [500, 1215], [585, 1130], [630, 980], [690, 880], [760, 885], [810, 990], [830, 1180], [838, 1500]];
  const out = [];
  for (let i = 0; i < key.length - 1; i++) for (let k = 0; k < 8; k++) { const f = k / 8; out.push([lerp(key[i][0], key[i + 1][0], f), lerp(key[i][1], key[i + 1][1], f)]); }
  out.push(key[key.length - 1]);
  let L = 0; const cum = [0];
  for (let i = 1; i < out.length; i++) { L += Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]); cum.push(L); }
  return { pts: out, cum, L };
})();
const CREST = PIPE.pts.reduce((b, p, i) => (p[1] < PIPE.pts[b][1] ? i : b), 0);
const LEVEL = 905, PR = 44;   // resting water level = the hump's inner floor
const fracAt = (i) => PIPE.cum[i] / PIPE.L;
const RISE_K = (() => { for (let i = 0; i <= CREST; i++) if (PIPE.pts[i][1] <= LEVEL) return fracAt(i); return fracAt(CREST); })();
const CREST_K = fracAt(CREST);
function sub(k0, k1) {
  const a = k0 * PIPE.L, b = k1 * PIPE.L, out = [];
  for (let i = 0; i < PIPE.pts.length - 1; i++) {
    const s0 = PIPE.cum[i], s1 = PIPE.cum[i + 1];
    if (s1 < a || s0 > b) continue;
    const p = PIPE.pts[i], q = PIPE.pts[i + 1], f0 = clamp((a - s0) / (s1 - s0)), f1 = clamp((b - s0) / (s1 - s0));
    if (!out.length) out.push([lerp(p[0], q[0], f0), lerp(p[1], q[1], f0)]);
    out.push([lerp(p[0], q[0], f1), lerp(p[1], q[1], f1)]);
  }
  return out;
}
const atK = (k) => { const s = sub(0, clamp(k, 0.0001, 1)); return s[s.length - 1]; };
function strokePts(c, pts, w, col) { if (pts.length < 2) return; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.lineWidth = w; c.strokeStyle = col; c.stroke(); }

// s: {bowl (water level y), tank (0..1), pipe: [[k0, k1], ...] water segments, draw (pipe drawn-on 0..1), bubbles, arrows}
function section(c, t, s) {
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  // floor + tank
  tornStrip(c, -60, 1430, 1200, 260, TL.brown, { seed: 71, rot: 0 });
  paper(c, SH.rect(150, 360, 420, 250), STICKER, { seed: 72, depth: 2 });
  c.save(); c.beginPath(); c.rect(170, 380, 380, 210); c.clip();
  const ty = lerp(590, 410, s.tank ?? 1); c.fillStyle = TL.water; c.fillRect(170, ty, 380, 600); c.fillStyle = dots(c, 'rgba(255,255,255,0.18)', 16, 3.5); c.fillRect(170, ty, 380, 600);
  c.restore();
  strokePts(c, [[360, 610], [360, 680]], 50, STICKER);
  // trap pipe: ceramic, hollow, water
  const dk = s.draw ?? 1, body = sub(0, dk);
  c.save(); shadowOn(c, 1.5); strokePts(c, body, PR * 2 + 34, '#2a2a2a'); c.restore();
  strokePts(c, body, PR * 2 + 26, STICKER);
  strokePts(c, body, PR * 2, '#2b3550');
  for (const [k0, k1] of s.pipe || []) if (k1 > k0) { strokePts(c, sub(k0, Math.min(k1, dk)), PR * 2 - 6, TL.water); }
  // bowl
  c.save(); shadowOn(c, 2); poly(c, BOWL.map(([x, y]) => [x + (x < 380 ? -26 : 26), y - (y < 700 ? 14 : 0)]).concat([[405, 1215]])); c.fillStyle = STICKER; c.fill(); c.restore();
  c.save(); poly(c, BOWL); c.fillStyle = '#2b3550'; c.fill(); c.clip();
  c.fillStyle = TL.water; c.fillRect(0, s.bowl ?? LEVEL, W, 800); c.fillStyle = dots(c, 'rgba(255,255,255,0.18)', 16, 3.5); c.fillRect(0, s.bowl ?? LEVEL, W, 800);
  if (s.swirl) { c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 6; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(390, (s.bowl ?? LEVEL) + 60 + i * 50, 150 - i * 40, 26 - i * 6, 0, st(t) * 6 + i, st(t) * 6 + i + 4); c.stroke(); } }
  c.restore();
  // flow chevrons along the water
  if (s.arrows) {
    for (let i = 0; i < 7; i++) {
      const k = ((st(t) * 0.45 + i / 7) % 1) * (s.arrows[1] - s.arrows[0]) + s.arrows[0], p = atK(k), q = atK(Math.min(1, k + 0.01)), a = Math.atan2(q[1] - p[1], q[0] - p[0]);
      c.save(); c.translate(p[0], p[1]); c.rotate(a); c.strokeStyle = STICKER; c.lineWidth = 7; c.beginPath(); c.moveTo(-10, -16); c.lineTo(8, 0); c.lineTo(-10, 16); c.stroke(); c.restore();
    }
  }
  if (s.bubbles) for (let i = 0; i < 6; i++) {
    const k = ((st(t) - s.bubbles) * 0.3 + i * 0.07); if (k < 0 || k > 0.75) continue;
    const p = atK(k); c.fillStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); c.arc(p[0] + Math.sin(i * 3) * 10, p[1], 12 + (i % 3) * 5, 0, TAU); c.fill();
  }
  c.restore();
}

CLKIT.scenes.hook = {
  prep(sc) { Object.assign(sc.T, { toilet: cue('toilet'), push: cue('push'), away: cue('away#1') }); },
  sfx(sc, S) { S('slap', sc.T.toilet); S('quack', sc.T.toilet + 0.3); S('marker', sc.T.push, { dur: 0.4, gain: -6 }); S('marker', sc.T.away + 0.1, { dur: 0.3, gain: -6 }); },
  draw(c, sc, t) {
    const T = sc.T;
    sheet(c, TL.aqua, { ht: [W, 0, '#7fd8f5', 1100, 30] });
    tornStrip(c, -60, 1260, 1250, 220, 'news', { seed: 5, rot: -0.05 });
    cut(c, 'toilet', 520, 900, { h: 980, e: enter(t, T.toilet, 'slap'), sh: 2.2 });
    cut(c, 'duck', 470, 560, { h: 200, e: enter(t, T.toilet + 0.25, 'down'), rot: wig(t, 2, 0.1) });
    if (t >= T.push) {
      mArrow(c, 600, 640, 980, 520, ez(t, T.push, T.push + 0.35), { color: INK, w: 14, bend: -0.15 });
      scrawl(c, 'push?', 880, 420, { size: 100, seed: 3, rot: -0.1 });
      mX(c, 860, 470, 130, ez(t, T.away + 0.1, T.away + 0.4), { color: TL.red, w: 24 });
    }
  },
  review: (sc) => [sc.T.away + 0.5],
};

CLKIT.scenes.suck = {
  prep(sc) { Object.assign(sc.T, { sucks: cue('sucks') }); shake(sc.T.sucks, 12, 0.5); },
  sfx(sc, S) { S('slurpS', sc.T.sucks - 0.05); S('stamp', sc.T.sucks + 0.1); },
  draw(c, sc, t) {
    const T = sc.T;
    sheet(c, TL.yellow, { ht: [0, H, '#f2b134', 1100, 30] });
    cut(c, 'toilet', 520, 1000, { h: 820, sh: 2.2, e: enter(t, T.at + 0.03, 'none') });
    const k = ez(t, T.sucks, T.sucks + 0.6, ease.in);
    cut(c, 'duck', lerp(470, 470, k), lerp(720, 860, k), { h: lerp(200, 20, k), rot: k * 8, sh: 1 });
    cut(c, 'straw', 610, 560, { h: 700, rot: 0.3, e: enter(t, T.at + 0.1, 'down'), sh: 1.6 });
    if (t >= T.sucks) { for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, r0 = 420, r1 = 200; marker(c, [[470 + Math.cos(a) * r0, 860 + Math.sin(a) * r0 * 0.5], [470 + Math.cos(a) * r1, 860 + Math.sin(a) * r1 * 0.5]], 1, { color: INK, w: 8, seed: i }); } ransom(c, 'SUCKS!', 540, 300, 180, { at: T.sucks, seed: 7, acc: TL.red, maxW: 700 }); }
  },
  review: (sc) => [sc.T.sucks + 0.3],
};

CLKIT.scenes.pipe = {
  prep(sc) { Object.assign(sc.T, { hidden: cue('Hidden'), curvy: cue('curvy'), hump: cue('hump#1') }); },
  sfx(sc, S) { S('rip', sc.T.hidden + 0.2); S('marker', sc.T.curvy, { dur: 0.8, gain: -5 }); S('pop', sc.T.hump); S('slap', sc.T.hump + 0.1); },
  draw(c, sc, t) {
    const T = sc.T;
    sheet(c, TL.navy, { ht: [W, 0, '#22325a', 1100, 30] });
    section(c, t, { draw: lerp(0.08, 1, ez(t, T.curvy, T.curvy + 0.9)), pipe: [[0, Math.min(RISE_K, lerp(0.08, 1, ez(t, T.curvy, T.curvy + 0.9)))]] });
    cut(c, 'toilet', 880, 330, { h: 380, rot: 0.08, e: enter(t, T.hidden, 'slap'), sh: 2 });
    tape(c, 880, 160, 160, -0.1, 3);
    if (t >= T.curvy) label(c, 'HIDDEN PIPE', 330, 1320, 50, { e: enter(t, T.curvy + 0.3, 'slap'), bg: TL.yellow, fg: INK, rot: -0.03 });
    if (t >= T.hump) {
      cut(c, 'camel', 860, 640, { h: 300, e: enter(t, T.hump, 'pop'), sh: 1.6 });
      mArrow(c, 790, 720, 720, 840, ez(t, T.hump + 0.1, T.hump + 0.4), { color: TL.yellow, w: 10, head: 26 });
      label(c, 'HUMP', 920, 830, 50, { e: enter(t, T.hump + 0.1, 'slap'), bg: TL.yellow, fg: INK, rot: 0.06 });
    }
  },
  review: (sc) => [sc.T.curvy + 0.6, sc.T.hump + 0.4],
};

CLKIT.scenes.flush = {
  prep(sc) { Object.assign(sc.T, { flush: cue('flush#1'), dumps: cue('dumps'), climbs: cue('climbs'), over: cue('over'), falls: cue('falls'), side: cue('side') }); },
  sfx(sc, S) { S('handleS', sc.T.flush); S('flushS', sc.T.dumps, { gain: -4 }); S('roar', sc.T.falls, { gain: -6 }); },
  draw(c, sc, t) {
    const T = sc.T;
    sheet(c, TL.navy, { ht: [W, 0, '#22325a', 1100, 30] });
    const tank = 1 - ez(t, T.dumps, T.dumps + 1.2), bowl = LEVEL - ez(t, T.dumps + 0.2, T.climbs, ease.out) * 150;
    const front = t < T.climbs ? RISE_K : t < T.falls ? lerp(RISE_K, CREST_K + 0.02, ez(t, T.climbs, T.over + 0.4)) : lerp(CREST_K + 0.02, 1, ez(t, T.falls, T.side + 0.3, ease.in));
    section(c, t, { tank, bowl, pipe: [[0, front]], swirl: t > T.dumps });
    // flush lever on the tank
    cut(c, 'lever', 150, 380, { w: 200, rot: t >= T.flush ? 0.5 : 0, e: enter(t, T.at + 0.05, 'pop'), sh: 1 });
    if (t >= T.flush) label(c, 'FLUSH', 250, 270, 50, { e: enter(t, T.flush, 'slap'), bg: TL.yellow, fg: INK, rot: -0.04 });
    if (t >= T.dumps) { for (let i = 0; i < 3; i++) mArrow(c, 300 + i * 60, 630, 320 + i * 60, 760, ez(t, T.dumps + i * 0.1, T.dumps + 0.4 + i * 0.1), { color: STICKER, w: 9, head: 22, bend: 0, seed: i }); }
    if (t >= T.climbs) { mArrow(c, 560, 1060, 660, 820, ez(t, T.climbs, T.climbs + 0.4), { color: TL.yellow, w: 11, bend: -0.2 }); label(c, 'UP & OVER', 840, 700, 42, { e: enter(t, T.over, 'slap'), bg: TL.yellow, fg: INK, rot: 0.05 }); }
    if (t >= T.falls) { mArrow(c, 900, 960, 900, 1300, ez(t, T.falls, T.falls + 0.4), { color: TL.yellow, w: 11, bend: 0 }); }
  },
  review: (sc) => [sc.T.dumps + 0.8, sc.T.over + 0.4, sc.T.side + 0.4],
};

CLKIT.scenes.siphon = {
  prep(sc) { Object.assign(sc.T, { pulls: cue('pulls'), every: cue('everything'), slurp: cue('slurp#1'), straw: cue('straw') }); },
  sfx(sc, S) { S('roar', sc.T.at + 0.1, { gain: -6 }); S('quack', sc.T.every); S('slap', sc.T.slurp - 0.3); S('slurpS', sc.T.slurp); },
  draw(c, sc, t) {
    const T = sc.T;
    sheet(c, TL.navy, { ht: [W, 0, '#22325a', 1100, 30] });
    const bowl = LEVEL - 150 + ez(t, T.at, T.straw + 0.6) * 380;
    section(c, t, { tank: 0.15, bowl, pipe: [[0, 1]], swirl: true, arrows: [0.05, 1] });
    // the duck gets slurped through the trap
    const dk = ez(t, T.every, T.slurp + 0.3, ease.inOut);
    if (dk < 1) { const p = dk < 0.15 ? [lerp(380, 405, dk / 0.15), lerp(bowl - 40, 1170, dk / 0.15)] : atK((dk - 0.15) / 0.85); cut(c, 'duck', p[0], p[1], { h: 110, rot: dk * 12, sh: 0.8 }); }
    if (t >= T.pulls) label(c, 'FALLING WATER PULLS', 540, 280, 46, { e: enter(t, T.pulls, 'slap'), bg: TL.yellow, fg: INK, rot: -0.03 });
    if (t >= T.slurp - 0.3) {
      cut(c, 'shake', 900, 560, { h: 520, rot: 0.08, e: enter(t, T.slurp - 0.3, 'right'), sh: 2 });
      if (t >= T.slurp) scrawl(c, 'SLURRRP!', 820, 860, { size: 96, color: TL.yellow, rot: -0.12, seed: 4 });
    }
  },
  review: (sc) => [sc.T.every + 0.5, sc.T.straw + 0.3],
};

CLKIT.scenes.define = {
  prep(sc) { Object.assign(sc.T, { siphon: cue('siphon') }); },
  sfx(sc, S) { S('slap', sc.T.at + 0.05); S('stamp', sc.T.siphon); S('type', sc.T.siphon + 0.2, { dur: 0.6, gain: -8 }); },
  draw(c, sc, t) {
    const T = sc.T;
    sheet(c, TL.yellow, { ht: [W, H, '#f2b134', 1100, 30] });
    c.save(); c.translate(540, 820); c.rotate(-0.03);
    const e = enter(t, T.at + 0.05, 'slap'); c.scale(e.s, e.s); c.rotate(e.r);
    paper(c, SH.crect(860, 600), STICKER, { seed: 81, depth: 2.4 });
    c.fillStyle = 'rgba(230,57,70,0.4)'; c.fillRect(-430, -190, 860, 3);
    for (let y = -130; y < 300; y += 58) { c.fillStyle = 'rgba(58,134,255,0.22)'; c.fillRect(-430, y, 860, 2); }
    c.font = `96px ${FONT.abril}`; c.fillStyle = INK; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText('si·phon', -380, -210);
    c.font = `38px ${FONT.type}`; c.fillStyle = TL.red; c.fillText('(noun)', 60, -214);
    typed(c, ['Water falling down one', 'side of a pipe pulls the', 'water behind it up and', 'over the other side.'], -380, -150, 44, ez(t, T.siphon + 0.15, T.siphon + 1.0, ease.lin));
    c.restore();
    tape(c, 130, 560, 200, -0.7, 8); tape(c, 950, 560, 200, 0.7, 9);
    label(c, "THAT'S A SIPHON", 540, 1250, 56, { e: enter(t, T.siphon, 'slap'), bg: INK, fg: TL.yellow, rot: 0.03 });
  },
  review: (sc) => [sc.T.siphon + 0.9],
};

CLKIT.scenes.gurgle = {
  prep(sc) { Object.assign(sc.T, { air: cue('air'), gurgle: cue('Gurgle'), stops: cue('stops') }); shake(sc.T.gurgle, 10, 0.6); },
  sfx(sc, S) { S('gurgleS', sc.T.air + 0.2); S('stamp', sc.T.stops); },
  draw(c, sc, t) {
    const T = sc.T;
    sheet(c, TL.navy, { ht: [W, 0, '#22325a', 1100, 30] });
    const brk = ez(t, T.gurgle + 0.3, T.stops + 0.2, ease.in);
    section(c, t, { tank: 0.3, bowl: 1180, pipe: [[0.12 + brk * 0.8, 1]].concat(brk < 1 ? [[0.0, 0.1 * (1 - brk)]] : []), bubbles: T.air });
    if (t >= T.air) { mArrow(c, 160, 1000, 330, 1140, ez(t, T.air, T.air + 0.3), { color: STICKER, w: 10 }); label(c, 'AIR GETS IN', 220, 940, 44, { e: enter(t, T.air, 'slap'), bg: STICKER, fg: INK, rot: -0.05 }); }
    if (t >= T.gurgle) ransom(c, 'GURGLE', 560 + Math.sin(st(t) * 20) * 10, 290, 150, { at: T.gurgle, seed: 31, acc: TL.aqua, maxW: 760 });
    if (t >= T.stops) headline(c, 'STOP.', 760, 640, 180, { e: enter(t, T.stops, 'slap'), color: STICKER, shadowCol: INK, rot: -0.06 });
  },
  review: (sc) => [sc.T.gurgle + 0.3, sc.T.stops + 0.4],
};

CLKIT.scenes.plug = {
  prep(sc) { Object.assign(sc.T, { left: cue('water left'), mistake: cue('mistake'), plug: cue('plug'), sewer: cue('sewer'), out: cue('smell out') }); },
  sfx(sc, S) { S('refill', sc.T.at + 0.1, { gain: -6 }); S('buzzer', sc.T.mistake, { gain: -8 }); S('pop', sc.T.plug); S('stinkS', sc.T.sewer); S('bonk', sc.T.out + 0.2); S('stamp', sc.T.out + 0.3); },
  draw(c, sc, t) {
    const T = sc.T;
    sheet(c, TL.navy, { ht: [W, 0, '#22325a', 1100, 30] });
    const fill = ez(t, T.at, T.mistake);
    section(c, t, { tank: lerp(0.3, 1, fill), bowl: lerp(1180, LEVEL, fill), pipe: [[0, RISE_K * fill]] });
    if (t >= T.mistake) label(c, 'NOT A MISTAKE', 380, 280, 50, { e: enter(t, T.mistake, 'slap'), bg: TL.yellow, fg: INK, rot: -0.03 });
    if (t >= T.plug) {
      const p = atK(RISE_K * 0.75);
      cut(c, 'plug', p[0] + 150, p[1] - 40, { h: 170, e: enter(t, T.plug, 'pop'), sh: 1.4 });
      label(c, 'WATER PLUG', p[0] - 60, p[1] + 180, 50, { e: enter(t, T.plug + 0.1, 'slap'), bg: TL.water, rot: 0.04 });
    }
    if (t >= T.sewer) {  // stink clouds rise up the outlet, bounce off the plug
      const R = rng(5);
      for (let i = 0; i < 5; i++) {
        const k = clamp((st(t) - T.sewer - i * 0.15) * 0.8), kk = k < 0.6 ? k : 0.6 - (k - 0.6) * 0.6, p = atK(1 - kk * 0.55);
        if (k <= 0) continue;
        c.save(); c.translate(p[0] + (R() - 0.5) * 30, p[1]); paper(c, SH.circle(0, 0, 34 + i * 4, 14).map(([x, y], j) => [x * (1 + (j % 2) * 0.25), y * (1 + (j % 2) * 0.25)]), 'rgba(128,185,24,0.88)', { seed: i + 30, depth: 0.8 }); c.restore();
      }
      label(c, 'SEWER SMELL', 860, 1360, 44, { e: enter(t, T.sewer, 'slap'), bg: TL.green, fg: INK, rot: 0.04 });
      cut(c, 'peg', 990, 1290, { h: 160, rot: 0.5, e: enter(t, T.sewer + 0.1, 'pop') });
    }
    if (t >= T.out + 0.3) burst(c, 860, 820, 150, { e: enter(t, T.out + 0.3, 'slap'), text: 'BLOCKED', fill: TL.yellow, n: 12, seed: 5, size: 60 });
  },
  review: (sc) => [sc.T.plug + 0.4, sc.T.out + 0.6],
};

CLKIT.scenes.end = {
  prep(sc) { Object.assign(sc.T, { flush: cue('flush#2'), slurp: cue('slurp#2') }); },
  sfx(sc, S) { S('handleS', sc.T.flush); S('slurpS', sc.T.slurp - 0.2); S('stamp', sc.T.slurp + 0.1); },
  draw(c, sc, t) {
    const T = sc.T;
    sheet(c, TL.aqua, { ht: [W, 0, '#7fd8f5', 1100, 30] });
    tornStrip(c, -60, 1260, 1250, 220, 'news', { seed: 5, rot: -0.05 });
    cut(c, 'toilet', 520, 900, { h: 980, e: enter(t, T.at + 0.05, 'slap'), sh: 2.2 });
    const k = ez(t, T.flush, T.slurp + 0.3, ease.in);
    cut(c, 'duck', 470, lerp(560, 700, k), { h: lerp(200, 30, k), rot: k * 10 });
    if (t >= T.slurp) ransom(c, 'SLURP!', 540, 260, 180, { at: T.slurp, seed: 41, acc: TL.red, maxW: 700 });
  },
  review: (sc) => [sc.T.slurp + 0.4],
};

CLKIT.warm = () => { for (const id of ['toilet', 'duck', 'straw', 'camel', 'lever', 'shake', 'plug', 'peg']) if (CL.img[id]) treated(id, 'color'); };
