// Collage kit: "Why Brain Freeze Hurts So Much". Cut-outs: kid_ouch, slushie, brain, ice, skull, scientist, siren, beanie,
// megaphone, thermo; print: sagittal (Gray's Anatomy fig. 994, public domain).
'use strict';

const FZ = { ice: '#8fd3f4', cobalt: '#2f5bd3', pink: '#ff5d8f', yellow: '#f7d046', red: '#e63946', navy: '#1b2a49', mint: '#9be3c4', cream: '#f3ecdc' };
CLKIT.accent = FZ.yellow;
// where the hard palate, tongue and brain-ward nerve path sit in the sagittal print (subject fractions)
const SAG = { palate: [[0.28, 0.58], [0.66, 0.58]], tongue: [0.5, 0.72], lips: [0.98, 0.64], nerve: [[0.47, 0.575], [0.4, 0.42], [0.32, 0.26], [0.22, 0.09]] };
const SAG_H = 1180, SAG_X = 560, SAG_Y = 800;
const sagPt = ([u, v]) => { const w = SAG_H * imgW('sagittal') / imgH('sagittal'); return [SAG_X + (u - 0.5) * w, SAG_Y + (v - 0.5) * SAG_H]; };

function iceShards(c, t, at, cx, cy, n, seed, d0 = 180, d1 = 520) {
  if (t < at) return;
  const R = rng(seed), k = ez(t, at, at + 0.6, ease.out);
  for (let i = 0; i < n; i++) {
    const a = R() * TAU, d = (d0 + R() * d1) * k, s = 30 + R() * 50, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d - k * 60;
    c.save(); c.translate(x, y); c.rotate(a + k * (R() - 0.5) * 4);
    paper(c, [[-s * 0.5, -s * 0.3], [s * 0.6, -s * 0.1], [-s * 0.1, s * 0.5]], R() < 0.5 ? '#dff4ff' : FZ.ice, { seed: i + seed, torn: 3, depth: 1 });
    c.restore();
  }
}
function vessel(c, pts, w, t, o = {}) {
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  const path = () => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) c.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); c.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]); };
  shadowOn(c, 1.5); path(); c.strokeStyle = STICKER; c.lineWidth = w + 16; c.stroke();
  c.shadowColor = 'transparent'; path(); c.strokeStyle = '#8f1022'; c.lineWidth = w; c.stroke();
  path(); c.strokeStyle = '#d62839'; c.lineWidth = w * 0.78; c.stroke();
  c.translate(-w * 0.12, -w * 0.16); path(); c.strokeStyle = 'rgba(255,170,170,0.55)'; c.lineWidth = w * 0.16; c.stroke();
  c.restore();
}
function along(pts, u) {  // point along a polyline (straight segments)
  let L = 0; const seg = [];
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
  let r = ((u % 1) + 1) % 1 * L;
  for (let i = 0; i < seg.length; i++) { if (r <= seg[i]) { const f = r / seg[i]; return [lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f)]; } r -= seg[i]; }
  return pts[pts.length - 1];
}

CLKIT.scenes.hook = {
  prep(sc) { Object.assign(sc.T, { cup: cue('One') , sip: cue('sip'), head: cue('and your head'), boom: cue('explodes') }); shake(sc.T.boom, 26, 0.45); flash(sc.T.boom, '#fff', 0.07); },
  sfx(sc, S) { S('slap', sc.T.cup); S('slurp', sc.T.sip); S('slap', sc.T.head); S('boom', sc.T.boom); S('freezeS', sc.T.boom + 0.05); },
  draw(c, sc, t) {
    const T = sc.T, boom = t >= T.boom;
    sheet(c, boom ? FZ.pink : FZ.ice, { ht: [W, 0, boom ? '#ff8fb1' : '#c4ecff', 1100, 30] });
    tornStrip(c, -60, 1180, 1250, 260, 'news', { seed: 11, rot: -0.12 });
    if (!boom) ransom(c, 'BRAIN FREEZE', W / 2, 190, 116, { at: 0.05, seed: 4, acc: FZ.cobalt });
    // the cup (until the kid takes over)
    const away = lin(t, T.head, T.head + 0.25);
    if (away < 1) {
      const bob = t > T.sip && t < T.head ? Math.sin(st(t) * 18) * 8 : 0;
      cut(c, 'slushie', 540 - away * 900, 950 + bob, { h: 980, rot: -0.05 - away * 0.6, e: enter(t, T.cup, 'slap') });
      if (t > T.sip && t < T.head) { mTicks(c, 560, 440, 60, 3, ez(t, T.sip, T.sip + 0.2), { color: INK, w: 9, len: 46 }); scrawl(c, 'slurrrp!', 830, 420, { size: 88, rot: 0.12, seed: 2 }); }
    }
    if (t >= T.head) {
      if (boom) {
        burst(c, 560, 470, 430, { e: enter(t, T.boom, 'pop', 0.2), fill: FZ.yellow, dotCol: 'rgba(255,93,143,0.6)', n: 16, seed: 3 });
        iceShards(c, t, T.boom, 560, 420, 16, 7);
      }
      cut(c, 'kid_ouch', 560, 1010, { h: 1250, e: enter(t, T.head, 'slap'), sh: 2 });
      if (boom) headline(c, 'KA-BOOM!', 540, 210, 190, { e: enter(t, T.boom + 0.05, 'slap'), color: STICKER, shadowCol: INK, rot: -0.05 });
    }
  },
  review: (sc) => [sc.T.sip + 0.3, sc.T.boom + 0.4],
};

CLKIT.scenes.reveal = {
  prep(sc) { Object.assign(sc.T, { brain: cue('brain#1'), ice: cue("didn't"), x: cue('freeze') + 0.1 }); },
  sfx(sc, S) { S('slap', sc.T.brain); S('pop', sc.T.ice); S('marker', sc.T.x, { dur: 0.4, gain: -6 }); S('stamp', sc.T.x + 0.35); },
  draw(c, sc, t) {
    const T = sc.T;
    sheet(c, FZ.cobalt, { ht: [0, H, '#4a74e8', 1200, 30] });
    tornStrip(c, -40, 300, 600, 180, 'news', { seed: 5, rot: 0.08 });
    tornStrip(c, 520, 1250, 640, 170, 'news', { seed: 6, rot: -0.1 });
    cut(c, 'brain', 540, 860, { h: 560, e: enter(t, T.brain, 'slap'), sh: 2, rot: wig(t, 3, 0.02) });
    cut(c, 'ice', 600, 560 + (1 - ez(t, T.ice, T.ice + 0.25, ease.out)) * -900, { h: 300, rot: 0.15, e: enter(t, T.ice, 'none') });
    mX(c, 600, 570, 190, ez(t, T.x, T.x + 0.35), { color: FZ.red, w: 26, seed: 4 });
    label(c, 'NOT FROZEN', 540, 1230, 54, { e: enter(t, T.x + 0.35, 'slap'), bg: FZ.red, rot: -0.04 });
  },
  review: (sc) => [sc.T.x + 0.6],
};

CLKIT.scenes.roof = {
  prep(sc) { Object.assign(sc.T, { cold: cue('The cold'), hit: cue('hit'), roof: cue('roof#1'), nerve: cue('big nerve') }); },
  sfx(sc, S) { S('slap', sc.T.at + 0.05); S('freezeS', sc.T.hit); S('marker', sc.T.roof, { dur: 0.5, gain: -6 }); S('zap', sc.T.nerve); S('zap', sc.T.nerve + 0.35, { gain: -4 }); },
  draw(c, sc, t) {
    const T = sc.T;
    sheet(c, 'graph', { scale: 1.4 });
    cut(c, 'sagittal', SAG_X, SAG_Y, { h: SAG_H, mode: 'duo:#1b2a49:#f6f1e6', rot: -0.02, e: enter(t, T.at + 0.05, 'slap'), border: 10, sh: 1.5 });
    tape(c, 330, 205, 230, -0.3, 2); tape(c, 820, 210, 230, 0.35, 3);
    const [p0, p1] = SAG.palate.map(sagPt);
    // blast of cold into the mouth
    if (t >= T.cold) {
      const lp = sagPt(SAG.lips), k = ez(t, T.cold, T.hit + 0.1, ease.out), mx = lerp(1350, p1[0] - 10, k), my = lerp(lp[1] + 40, p1[1] + 48, k);
      c.save(); c.translate(mx, my); c.rotate(Math.PI + 0.25); c.scale(0.7, 0.7); c.translate(-290, 0);
      paper(c, [[0, -40], [170, -40], [170, -85], [290, 0], [170, 85], [170, 40], [0, 40]], FZ.ice, { seed: 8, torn: 5, depth: 1.6 });
      c.restore();
      if (t >= T.hit) iceShards(c, t, T.hit, (p0[0] + p1[0]) / 2 + 60, p1[1] + 25, 9, 21, 30, 110);
    }
    if (t >= T.roof) {
      mCircle(c, (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, 230, 60, ez(t, T.roof, T.roof + 0.4), { color: FZ.red, w: 13, seed: 6 });
      label(c, 'ROOF OF MOUTH', 640, 1310, 46, { e: enter(t, T.roof + 0.3, 'slap'), bg: FZ.red, rot: 0.03 });
    }
    if (t >= T.nerve) {
      const N = SAG.nerve.map(sagPt), flick = Math.floor(st(t) * 12) % 2;
      marker(c, N, ez(t, T.nerve, T.nerve + 0.35), { color: flick ? FZ.yellow : '#fff3a0', w: 18, seed: 9, boil: 6 });
      label(c, 'BIG NERVE', N[3][0] + 180, N[3][1] + 40, 46, { e: enter(t, T.nerve + 0.2, 'slap'), bg: INK, fg: FZ.yellow, rot: -0.05 });
    }
  },
  review: (sc) => [sc.T.roof + 0.5, sc.T.nerve + 0.6],
};

CLKIT.scenes.panic = {
  prep(sc) { Object.assign(sc.T, { sci: cue('Scientists'), panic: cue('panics'), brain: cue('thinks your brain'), hat: cue('getting cold') }); shake(sc.T.panic, 14, 0.3); },
  sfx(sc, S) { S('slap', sc.T.sci); S('alarm', sc.T.panic); S('slap', sc.T.brain); S('pop', sc.T.hat); S('shiver', sc.T.hat + 0.2); },
  draw(c, sc, t) {
    const T = sc.T, alarm = t >= T.panic && t < T.brain && Math.floor(st(t) * 6) % 2 === 0;
    sheet(c, alarm ? '#ffb000' : FZ.yellow, { ht: [W, H * 0.3, alarm ? FZ.red : '#ff9f43', 900, 28] });
    tornStrip(c, 560, 140, 560, 150, 'news', { seed: 31, rot: 0.06 });
    cut(c, 'scientist', 270, 1130, { h: 1000, mode: 'ht', e: enter(t, T.sci, 'left'), sh: 2 });
    if (t >= T.panic) {
      cut(c, 'siren', 820, 330, { h: 300, e: enter(t, T.panic, 'pop'), rot: wig(t, 4, 0.08) });
      if (alarm) mTicks(c, 820, 330, 170, 5, 1, { color: FZ.red, w: 12, len: 60, spread: 0.5 });
      ransom(c, 'PANIC!', 560, 610, 150, { at: T.panic, seed: 9, acc: FZ.red, maxW: 700 });
    }
    if (t >= T.brain) {
      const shiv = t >= T.hat ? Math.sin(st(t) * 40) * 9 : 0;
      cut(c, 'brain', 730 + shiv, 1020, { h: 420, e: enter(t, T.brain, 'pop'), sh: 2 });
      cut(c, 'beanie', 735 + shiv, 830 + (1 - ez(t, T.hat, T.hat + 0.2, ease.out)) * -900, { h: 300, rot: -0.12, e: enter(t, T.hat, 'none') });
      if (t >= T.hat) { scrawl(c, 'brrr!', 900, 1260, { size: 96, color: FZ.cobalt, rot: -0.1, seed: 4 }); mTicks(c, 735, 1000, 250, 4, 1, { color: FZ.cobalt, w: 8, a0: 0, spread: 0.35, len: 40 }); }
    }
  },
  review: (sc) => [sc.T.panic + 0.4, sc.T.hat + 0.4],
};

// the vessel behind the eyes, seen through a hole torn in a halftone close-up
const HOLE = (seed) => jag(SH.ellipse(540, 520, 400, 200, 30), seed, 22, 30);
const VPATH = [[120, 560], [320, 470], [540, 540], [760, 460], [980, 550]];
CLKIT.scenes.vessel = {
  prep(sc) { Object.assign(sc.T, { blood: cue('blood vessel'), hole: cue('behind'), swell: cue('swells'), fast: cue('fast'), rush: cue('rushing'), warm: cue('warm blood') }); shake(sc.T.swell, 10, 0.3); shake(sc.T.fast, 14, 0.25); },
  sfx(sc, S) { S('rip', sc.T.hole); S('inflate', sc.T.swell); S('heart', sc.T.fast); S('heart', sc.T.fast + 0.45); S('rush', sc.T.rush); },
  draw(c, sc, t) {
    const T = sc.T;
    sheet(c, FZ.pink);
    cut(c, 'kid_ouch', 540, 800, { h: 2300, ax: 0.47, ay: 0.255, mode: 'ht:#1b2a49:#fbe3ea', border: 0, sh: 0, boil: 1 });
    if (t >= T.hole) {
      const k = ap(t, T.hole, 0.3), hp = HOLE(5).map(([x, y]) => [540 + (x - 540) * k, 520 + (y - 520) * k]);
      c.save(); shadowOn(c, 2); poly(c, jag(hp, 9, 8, 10)); c.fillStyle = STICKER; c.fill(); c.restore();
      c.save(); poly(c, hp); c.clip();
      c.fillStyle = '#4a0b16'; c.fillRect(0, 300, W, 800);
      c.fillStyle = dots(c, 'rgba(255,90,120,0.25)', 18, 5); c.fillRect(0, 300, W, 800);
      const sw = t < T.swell ? 34 : lerp(34, 120, ez(t, T.swell, T.swell + 0.5, ease.out)) + (t > T.fast ? Math.max(0, Math.sin((st(t) - T.fast) * 9)) * 18 : 0);
      for (const B of [[[300, 470], [250, 390], [180, 350]], [[540, 540], [600, 440], [690, 390]], [[760, 460], [820, 560], [900, 640]], [[320, 480], [360, 590], [300, 680]]]) vessel(c, B, sw * 0.42, t);
      vessel(c, VPATH, sw, t);
      if (t >= T.rush) {
        for (let i = 0; i < 9; i++) {
          const [x, y] = along(VPATH, i / 9 + (st(t) - T.rush) * 0.55);
          c.save(); c.translate(x, y); paper(c, SH.circle(0, 0, 20), '#ff6b6b', { seed: i + 40, depth: 0.6 }); c.restore();
        }
      }
      c.restore();
      if (t >= T.blood) label(c, 'BLOOD VESSEL', 540, 1080, 50, { e: enter(t, T.hole + 0.2, 'slap'), bg: INK, rot: -0.03 });
    }
    if (t >= T.swell) headline(c, 'SWELLS UP!', 540, 1330, 170, { e: enter(t, T.swell, 'slap'), color: INK, shadowCol: INK, strip: FZ.yellow, rot: -0.04 });
    if (t >= T.warm) {
      label(c, 'WARM BLOOD', 560, 200, 52, { e: enter(t, T.warm, 'slap'), bg: '#ff8c1a', fg: INK, rot: 0.04 });
      mArrow(c, 200, 250, 330, 420, ez(t, T.warm, T.warm + 0.35), { color: STICKER, w: 12, bend: -0.2 });
    }
  },
  review: (sc) => [sc.T.hole + 0.5, sc.T.rush + 0.4],
};

CLKIT.scenes.pressure = {
  prep(sc) { Object.assign(sc.T, { skull: cue('skull'), room: cue('no room'), press: cue('Pressure'), pain: cue('Pain') }); shake(sc.T.pain, 30, 0.5); flash(sc.T.pain, '#fff', 0.08); },
  sfx(sc, S) { S('slap', sc.T.skull); S('squeeze', sc.T.room); S('squeeze', sc.T.press); S('boom', sc.T.pain); S('stamp', sc.T.pain); },
  draw(c, sc, t) {
    const T = sc.T, pain = t >= T.pain;
    sheet(c, pain ? FZ.red : FZ.navy, { ht: [0, 0, pain ? '#ff6b6b' : '#2e4374', 1100, 30] });
    const sq = t >= T.press ? 1 + Math.sin(st(t) * 14) * 0.035 * (pain ? 1.8 : 1) : 1;
    const growth = ez(t, T.skull + 0.2, T.press, ease.inOut);
    const SK = { x: 540, y: 820, h: 820 };
    cut(c, 'skull', SK.x, SK.y, { h: SK.h, e: enter(t, T.skull, 'slap'), sx: sq, sy: 2 - sq, sh: 2, mode: 'bw' });
    if (t >= T.skull + 0.2) {  // a swelling vessel coil squeezed under the cranium
      c.save(); c.translate(SK.x - 20, SK.y - 170); c.scale(sq, 2 - sq);
      const P = [[-200, 40], [-120, -60], [0, 20], [120, -70], [210, 30]];
      vessel(c, P, lerp(40, 105, growth), t);
      c.restore();
    }
    if (t >= T.room) {
      const k = ez(t, T.room, T.room + 0.3);
      [[-0.9, -1], [0, -1.25], [0.9, -1]].forEach(([dx, dy], i) => mArrow(c, SK.x + dx * 150, SK.y - 200 + dy * 40, SK.x + dx * 330, SK.y - 200 + dy * 230, k, { color: FZ.yellow, w: 12, seed: i + 3, bend: 0 }));
      if (!pain) label(c, 'NO ROOM', 540, 1300, 56, { e: enter(t, T.room + 0.2, 'slap'), bg: FZ.yellow, fg: INK });
    }
    if (t >= T.press && !pain) headline(c, 'PRESSURE', 540, 220, 200, { e: enter(t, T.press, 'slap'), color: STICKER });
    if (pain) {
      burst(c, 540, 640, 480, { e: enter(t, T.pain, 'slap'), text: 'PAIN!', fill: FZ.yellow, dotCol: 'rgba(230,57,70,0.55)', n: 18, seed: 12, size: 260 });
      cut(c, 'kid_ouch', 800, 1180, { h: 640, e: enter(t, T.pain + 0.1, 'up'), rot: 0.08, sh: 2 });
    }
  },
  review: (sc) => [sc.T.room + 0.4, sc.T.pain + 0.3],
};

CLKIT.scenes.yell = {
  prep(sc) { Object.assign(sc.T, { brain: cue('brain#3'), yell: cue('yelling'), stop: cue('stop'), that: cue('that') }); shake(sc.T.stop, 16, 0.4); },
  sfx(sc, S) { S('slap', sc.T.brain); S('pop', sc.T.yell); S('alarm', sc.T.stop, { gain: -6 }); S('marker', sc.T.that, { dur: 0.35, gain: -6 }); S('whoosh', sc.T.that + 0.4); },
  draw(c, sc, t) {
    const T = sc.T;
    sheet(c, FZ.red, { ht: [W, H, '#ff6b6b', 1100, 30] });
    tornStrip(c, -40, 1080, 700, 200, 'news', { seed: 41, rot: 0.1 });
    const yell = t >= T.stop ? Math.sin(st(t) * 30) * 6 : 0;
    cut(c, 'brain', 330 + yell, 1000, { h: 420, e: enter(t, T.brain, 'slap'), rot: -0.06, sh: 2 });
    cut(c, 'megaphone', 640, 920, { h: 300, rot: -0.35, e: enter(t, T.yell, 'pop'), sh: 2 });
    if (t >= T.stop) {
      c.save(); c.translate(560, 420);
      const e = enter(t, T.stop, 'pop', 0.2); c.scale(e.s, e.s); c.rotate(e.r);
      paper(c, [...SH.ellipse(0, 0, 470, 260, 36)].concat([]), STICKER, { seed: 3, depth: 2 });
      paper(c, [[40, 230], [140, 380], [180, 220]], STICKER, { seed: 4, depth: 0 });
      c.restore();
      ransom(c, 'STOP', 560, 330, 150, { at: T.stop, seed: 21, acc: FZ.red, maxW: 600 });
      if (t >= T.stop + 0.3) ransom(c, 'DRINKING THAT!', 560, 500, 84, { at: T.stop + 0.3, seed: 22, acc: FZ.cobalt, maxW: 780, stagger: 0.03 });
    }
    const kick = lin(t, T.that + 0.4, T.that + 0.65);
    cut(c, 'slushie', 860 + kick * 500, 1180 - kick * 300, { h: 520, rot: 0.15 + kick * 1.2, e: enter(t, T.brain + 0.15, 'right') });
    if (t >= T.that && kick < 1) mX(c, 860, 1180, 170, ez(t, T.that, T.that + 0.3), { color: INK, w: 22, seed: 8 });
  },
  review: (sc) => [sc.T.that + 0.2],
};

CLKIT.scenes.fix = {
  prep(sc) { Object.assign(sc.T, { fix: cue('The fix'), press: cue('Press'), tongue: cue('tongue'), warm: cue('Warm it') }); },
  sfx(sc, S) { S('slap', sc.T.fix); S('squish', sc.T.tongue + 0.3); S('melt', sc.T.warm); S('pin', sc.T.warm + 0.4); },
  draw(c, sc, t) {
    const T = sc.T;
    sheet(c, FZ.mint, { ht: [0, H, '#c6f2df', 1100, 30] });
    cut(c, 'sagittal', SAG_X, SAG_Y, { h: SAG_H, mode: 'duo:#1b2a49:#f6f1e6', rot: 0.015, e: enter(t, T.at + 0.05, 'slap'), border: 10, sh: 1.5 });
    tape(c, 340, 205, 230, -0.35, 7); tape(c, 800, 205, 230, 0.3, 8);
    ransom(c, 'THE FIX?', 540, 160, 120, { at: T.fix, seed: 31, acc: FZ.cobalt, maxW: 700 });
    const [p0, p1] = SAG.palate.map(sagPt), tg = sagPt(SAG.tongue), pm = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2];
    // ice on the palate melts once the tongue warms it
    const melt = 1 - ez(t, T.warm, T.warm + 0.8);
    if (melt > 0) {
      const R = rng(55);
      for (let i = 0; i < 6; i++) { const x = lerp(p0[0], p1[0], (i + 0.5) / 6), s = (26 + R() * 16) * melt; c.save(); c.translate(x, pm[1] + 22); c.rotate(R() * 3); paper(c, [[-s, -s * 0.4], [s, -s * 0.2], [0, s * 0.8]], '#dff4ff', { seed: i + 60, torn: 3 }); c.restore(); }
    }
    if (t >= T.press) {
      const k = ez(t, T.tongue, T.tongue + 0.5);
      c.save(); c.globalAlpha = 0.8; c.translate(tg[0], lerp(tg[1], tg[1] - 60, k));
      paper(c, SH.ellipse(0, 0, 230, 120), '#ff8fb1', { seed: 71, depth: 1, torn: 4 }); c.restore();
      mArrow(c, tg[0] + 40, tg[1] + 40, pm[0] + 40, pm[1] + 50, ez(t, T.press, T.tongue + 0.4), { color: FZ.red, w: 14, bend: 0.25 });
      label(c, 'TONGUE UP', 300, 1320, 48, { e: enter(t, T.tongue, 'slap'), bg: FZ.red, rot: -0.04 });
    }
    if (t >= T.warm) {
      for (let i = 0; i < 3; i++) mZig(c, pm[0] - 120 + i * 120, pm[1] - 10, pm[0] - 100 + i * 120, pm[1] - 190, 5, ez(t, T.warm + i * 0.1, T.warm + 0.4 + i * 0.1), { color: '#ff8c1a', w: 12, amp: 14, seed: i + 80 });
      label(c, 'WARM IT UP', 760, 1330, 48, { e: enter(t, T.warm + 0.2, 'slap'), bg: '#ff8c1a', fg: INK, rot: 0.05 });
    }
  },
  review: (sc) => [sc.T.tongue + 0.5, sc.T.warm + 0.7],
};

CLKIT.scenes.end = {
  prep(sc) { Object.assign(sc.T, { take: cue('take another'), sip: cue('sip#2') }); },
  sfx(sc, S) { S('slap', sc.T.take); S('slurp', sc.T.sip); },
  draw(c, sc, t) {
    const T = sc.T;
    sheet(c, FZ.ice, { ht: [W, 0, '#c4ecff', 1100, 30] });
    tornStrip(c, -60, 1180, 1250, 260, 'news', { seed: 11, rot: -0.12 });
    ransom(c, 'BRAIN FREEZE', W / 2, 190, 116, { at: T.at + 0.05, seed: 4, acc: FZ.cobalt });
    cut(c, 'slushie', 540, 950, { h: 980, rot: -0.05, e: enter(t, T.take, 'slap') });
    if (t >= T.sip) { mTicks(c, 560, 440, 60, 3, ez(t, T.sip, T.sip + 0.2), { color: INK, w: 9, len: 46 }); scrawl(c, 'again?', 830, 420, { size: 92, rot: 0.12, seed: 2, color: FZ.red }); }
  },
  review: (sc) => [sc.T.sip + 0.4],
};

CLKIT.warm = () => {
  for (const [id, m] of [['kid_ouch', 'color'], ['slushie', 'color'], ['brain', 'color'], ['ice', 'color'], ['skull', 'bw'], ['scientist', 'ht'],
    ['siren', 'color'], ['beanie', 'color'], ['megaphone', 'color'], ['sagittal', 'duo:#1b2a49:#f6f1e6']]) if (CL.img[id]) treated(id, m, id === 'sagittal' ? 10 : undefined);
};
