// Collage kit: "What Actually Cracks When You Crack Your Knuckles". Cut-outs: hands, bones, gauge, mri, tv, clock, old_hands,
// doctor, trophy, scientist, calendar; print: xray (Röntgen's "Hand mit Ringen", 1895, public domain).
'use strict';

const KN = { purple: '#7b61ff', lilac: '#c9b8ff', yellow: '#f7d046', pink: '#ff8fb1', mint: '#9be3c4', navy: '#16213e', cream: '#f3ecdc', red: '#e63946', green: '#2a9d4f', blue: '#8ecae6' };
CLKIT.accent = KN.yellow;
const TV = { screen: [0.43, 0.46, 0.62, 0.56] };   // screen centre and size in the tv cut-out (subject fractions)

function bubble(c, x, y, r, a = 1) {
  if (r < 1) return;
  c.save(); c.globalAlpha = a;
  c.shadowColor = 'rgba(0,0,0,0.18)'; c.shadowBlur = 8 * RS; c.shadowOffsetY = 4 * RS;
  c.fillStyle = 'rgba(255,255,255,0.78)'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  c.shadowColor = 'transparent';
  c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = Math.max(2, r * 0.06); c.stroke();
  c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(x - r * 0.35, y - r * 0.38, r * 0.22, r * 0.13, -0.6, 0, TAU); c.fill();
  c.restore();
}
// the joint: two finger bones end to end; `gap` pulls them apart, the fluid capsule stretches between
function joint(c, t, x, y, w, gap, o = {}) {
  const half = (side) => (cc, iw, ih, p) => { if (side < 0) cc.rect(0, 0, p + iw * 0.5, ih + p * 2); else cc.rect(p + iw * 0.5, 0, iw + p, ih + p * 2); };
  if (o.capsule) {
    c.save(); c.globalAlpha = o.capsule;
    paper(c, SH.ellipse(x, y, 120 + gap * 0.6, 110 - gap * 0.12, 30), 'rgba(142,202,230,0.85)', { seed: 12, depth: 0.6, grain: false });
    c.restore();
    if (o.fluid) {  // slippery sheen
      const f = Math.floor(st(t) * 12);
      c.save(); c.globalAlpha = 0.7 * o.capsule; c.strokeStyle = '#ffffff'; c.lineWidth = 6; c.lineCap = 'round';
      for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(x - 30 + i * 30, y - 20 + ((f + i) % 3) * 8, 40 + i * 10, 3.6, 4.6); c.stroke(); }
      c.restore();
    }
  }
  cut(c, 'bones', x - gap / 2, y, { w, clip: half(-1), e: o.e, sh: 1.8, seed: 3 });
  cut(c, 'bones', x + gap / 2, y, { w, clip: half(1), e: o.e, sh: 1.8, seed: 4 });
}

CLKIT.scenes.hook = {
  prep(sc) { Object.assign(sc.T, { hands: cue('That'), crack: cue('crack#1'), knuck: cue('knuckles#1') }); shake(sc.T.crack, 22, 0.3); flash(sc.T.crack, '#fff', 0.05); },
  sfx(sc, S) { S('slap', sc.T.hands); S('pop', sc.T.crack); S('stamp', sc.T.knuck); },
  draw(c, sc, t) {
    const T = sc.T;
    sheet(c, KN.purple, { ht: [W, 0, '#9580ff', 1100, 30] });
    tornStrip(c, -60, 1220, 1250, 240, 'news', { seed: 3, rot: -0.07 });
    if (t >= T.crack) burst(c, 540, 820, 470, { e: enter(t, T.crack, 'slap'), fill: KN.yellow, n: 16, seed: 4, dotCol: 'rgba(123,97,255,0.5)' });
    cut(c, 'hands', 540, 860, { w: 980, e: enter(t, T.hands, 'slap'), sh: 2.2 });
    if (t >= T.crack) { mTicks(c, 540, 700, 320, 5, 1, { color: STICKER, w: 12, len: 60, spread: 0.35 }); headline(c, 'CRACK!', 540, 270, 230, { e: enter(t, T.crack, 'slap'), color: STICKER, rot: -0.06 }); }
    if (t >= T.knuck) ransom(c, 'KNUCKLES?', 540, 1360, 120, { at: T.knuck, seed: 9, acc: KN.pink, maxW: 820 });
  },
  review: (sc) => [sc.T.crack + 0.3, sc.T.knuck + 0.5],
};

CLKIT.scenes.bones = {
  prep(sc) { Object.assign(sc.T, { not: cue('not'), bones: cue('bones#1') }); },
  sfx(sc, S) { S('xray', sc.T.at + 0.05); S('marker', sc.T.not, { dur: 0.4, gain: -6 }); S('stamp', sc.T.bones + 0.2); },
  draw(c, sc, t) {
    const T = sc.T;
    sheet(c, KN.navy, { ht: [0, H, '#24345e', 1100, 30] });
    cut(c, 'xray', 540, 820, { h: 1150, border: 16, rot: 0.03, e: enter(t, T.at + 0.05, 'slap'), sh: 2 });
    tape(c, 300, 270, 230, -0.4, 6); tape(c, 790, 270, 230, 0.4, 7);
    mX(c, 540, 760, 300, ez(t, T.not, T.not + 0.4), { color: KN.red, w: 34, seed: 2 });
    label(c, 'NOT BONES', 540, 1400, 64, { e: enter(t, T.bones, 'slap'), bg: KN.red, rot: -0.03 });
  },
  review: (sc) => [sc.T.bones + 0.4],
};

CLKIT.scenes.joint = {
  prep(sc) { Object.assign(sc.T, { bones: cue('your bones#2'), pocket: cue('pocket'), fluid: cue('slippery') }); },
  sfx(sc, S) { S('slap', sc.T.at + 0.1); S('squish', sc.T.pocket); S('squish', sc.T.fluid + 0.2); },
  draw(c, sc, t) {
    const T = sc.T;
    sheet(c, KN.lilac, { ht: [W, H, '#ddd1ff', 1100, 30] });
    ransom(c, 'BETWEEN', 540, 300, 120, { at: T.at + 0.1, seed: 11, acc: KN.purple, maxW: 700 });
    joint(c, t, 540, 860, 1060, 30, { e: enter(t, T.at + 0.1, 'slap'), capsule: ap(t, T.pocket, 0.25), fluid: t >= T.fluid });
    if (t >= T.pocket) { mArrow(c, 300, 1220, 470, 950, ez(t, T.pocket, T.pocket + 0.3), { color: INK, w: 11, bend: -0.2 }); label(c, 'TINY POCKET', 300, 1290, 50, { e: enter(t, T.pocket, 'slap'), bg: INK, fg: KN.yellow, rot: -0.04 }); }
    if (t >= T.fluid) label(c, 'SLIPPERY FLUID', 680, 1400, 50, { e: enter(t, T.fluid, 'slap'), bg: '#3a86c8', rot: 0.04 });
  },
  review: (sc) => [sc.T.fluid + 0.5],
};

CLKIT.scenes.pop = {
  prep(sc) { Object.assign(sc.T, { pull: cue('pull'), apart: cue('apart'), press: cue('pressure'), drops: cue('drops'), gas: cue('gas bubble'), pops: cue('pops'), crack: cue('Crack#2') }); shake(sc.T.crack, 28, 0.4); flash(sc.T.crack, '#fff', 0.06); },
  sfx(sc, S) { S('stretch', sc.T.pull); S('down', sc.T.drops); S('bubble', sc.T.gas); S('bubble', sc.T.pops, { gain: 3 }); S('pop', sc.T.crack, { gain: 3 }); S('stamp', sc.T.crack); },
  draw(c, sc, t) {
    const T = sc.T, crack = t >= T.crack;
    sheet(c, crack ? KN.pink : KN.yellow, { ht: [0, 0, crack ? '#ffb3c8' : '#f2b134', 1100, 30] });
    const gap = 30 + ez(t, T.pull, T.apart + 0.3, ease.out) * 150;
    joint(c, t, 540, 940, 1060, gap, { capsule: 1, fluid: true });
    if (t >= T.pull) { mArrow(c, 380, 1180, 120, 1180, ez(t, T.pull, T.pull + 0.3), { color: INK, w: 12, bend: 0 }); mArrow(c, 700, 1180, 960, 1180, ez(t, T.pull, T.pull + 0.3), { color: INK, w: 12, bend: 0 }); }
    // pressure gauge with our needle
    if (t >= T.press - 0.3) {
      const GX = 780, GY = 420, e = enter(t, T.press - 0.3, 'pop');
      cut(c, 'gauge', GX, GY, { h: 340, e, sh: 1.8 });
      if (e && e.s > 0.9) {
        const ang = lerp(0.6, -2.2, ez(t, T.drops, T.drops + 0.4, ease.out));
        c.save(); c.translate(GX, GY); c.rotate(ang); paper(c, [[-8, 10], [0, -120], [8, 10]], KN.red, { seed: 3, depth: 1 }); c.restore();
      }
      label(c, 'PRESSURE', GX, GY + 220, 44, { e: enter(t, T.press, 'slap'), bg: INK, rot: 0.04 });
    }
    if (t >= T.gas) {
      const r = t < T.pops ? 18 : lerp(18, 85, ap(t, T.pops, 0.2));
      bubble(c, 540, 940, r);
      label(c, 'GAS BUBBLE', 300, 640, 50, { e: enter(t, T.gas, 'slap'), bg: KN.purple, rot: -0.05 });
      mArrow(c, 330, 690, 500, 890, ez(t, T.gas, T.gas + 0.3), { color: INK, w: 10 });
    }
    if (crack) burst(c, 540, 300, 300, { e: enter(t, T.crack, 'slap'), text: 'CRACK!', fill: KN.yellow, n: 15, seed: 8, size: 150 });
  },
  review: (sc) => [sc.T.drops + 0.5, sc.T.pops + 0.4, sc.T.crack + 0.3],
};

CLKIT.scenes.mri = {
  prep(sc) { Object.assign(sc.T, { sci: cue('Scientists'), film: cue('filmed'), mri: cue('MRI') }); },
  sfx(sc, S) { S('slap', sc.T.sci); S('slap', sc.T.film); S('mriS', sc.T.film + 0.2, { gain: -6 }); S('pin', sc.T.mri + 0.3); },
  draw(c, sc, t) {
    const T = sc.T;
    sheet(c, KN.mint, { ht: [W, 0, '#c6f2df', 1100, 30] });
    cut(c, 'mri', 600, 1180, { w: 900, e: enter(t, T.mri - 0.2, 'up'), sh: 2 });
    cut(c, 'scientist', 190, 1250, { h: 700, mode: 'ht', e: enter(t, T.sci, 'left'), sh: 2 });
    // the tv shows the scan: two grey bones and a white bubble on black, with scan lines
    const TH = 560, TX = 560, TY = 520, tw = TH * imgW('tv') / imgH('tv');
    const e = enter(t, T.film, 'slap');
    cut(c, 'tv', TX, TY, { h: TH, e, sh: 2, rot: -0.03 });
    if (e && e.s > 0.95) {
      const [u, v, sw, sh] = TV.screen, sx = TX + (u - 0.5) * tw, sy = TY + (v - 0.5) * TH, W2 = sw * tw / 2, H2 = sh * TH / 2;
      c.save(); c.translate(sx, sy); c.rotate(-0.03); c.beginPath(); c.roundRect(-W2, -H2, W2 * 2, H2 * 2, 24); c.clip();
      c.fillStyle = '#0d0f12'; c.fillRect(-W2, -H2, W2 * 2, H2 * 2);
      c.fillStyle = '#9aa3ab'; c.beginPath(); c.roundRect(-W2, -26, W2 - 30, 52, 26); c.fill(); c.beginPath(); c.roundRect(30, -26, W2, 52, 26); c.fill();
      const pr = ((st(t) - T.film) % 1.2) / 1.2;
      bubble(c, 0, 0, pr < 0.5 ? 6 : 30, 0.9);
      c.fillStyle = 'rgba(255,255,255,0.07)'; for (let y = -H2; y < H2; y += 8) c.fillRect(-W2, y, W2 * 2, 3);
      c.restore();
      if (Math.floor(st(t) * 2) % 2 === 0) { c.fillStyle = KN.red; c.beginPath(); c.arc(sx - W2 + 40, sy - H2 + 36, 14, 0, TAU); c.fill(); }
    }
    if (t >= T.mri) label(c, 'FILMED IN AN MRI', 560, 870, 46, { e: enter(t, T.mri, 'slap'), bg: INK, fg: KN.yellow, rot: 0.03 });
  },
  review: (sc) => [sc.T.mri + 0.5],
};

CLKIT.scenes.cool = {
  prep(sc) { Object.assign(sc.T, { cant: cue("can't"), twenty: cue('twenty'), gas: cue('The gas'), melt: cue('melt') }); },
  sfx(sc, S) { S('buzzer', sc.T.cant); S('slap', sc.T.twenty); S('tick', sc.T.twenty + 0.2, { gain: -6 }); S('fizz', sc.T.melt); },
  draw(c, sc, t) {
    const T = sc.T;
    sheet(c, KN.pink, { ht: [0, H, '#ffb3c8', 1100, 30] });
    const CX = 540, CY = 640;
    cut(c, 'clock', CX, CY, { h: 560, e: enter(t, T.at + 0.05, 'slap'), sh: 2, rot: t >= T.twenty ? Math.sin(st(t) * 30) * 0.03 : 0 });
    if (t >= T.twenty) {
      const k = ez(t, T.twenty, T.melt + 0.8, ease.lin);
      c.save(); c.strokeStyle = KN.red; c.lineWidth = 18; c.lineCap = 'round'; c.beginPath(); c.arc(CX, CY + 30, 330, -Math.PI / 2, -Math.PI / 2 + TAU * k); c.stroke(); c.restore();
      ransom(c, '20 MIN', 540, 230, 150, { at: T.twenty, seed: 21, acc: KN.yellow, maxW: 600 });
    }
    if (t >= T.cant) label(c, 'NO RE-CRACK', 540, 1050, 54, { e: enter(t, T.cant, 'slap'), bg: INK, fg: KN.yellow, rot: -0.03 });
    if (t >= T.gas) {
      const r = lerp(60, 0, ez(t, T.melt, T.melt + 1.2));
      c.save(); paper(c, SH.ellipse(540, 1290, 220, 110, 30), 'rgba(142,202,230,0.9)', { seed: 31, depth: 1, grain: false }); c.restore();
      bubble(c, 540, 1290, r);
      if (t >= T.melt) { const R = rng(Math.floor(st(t) * 12)); for (let i = 0; i < 6; i++) bubble(c, 480 + R() * 120, 1250 + R() * 80, 6 + R() * 6, 0.8); scrawl(c, 'melting back in...', 540, 1430, { size: 62, seed: 8 }); }
    }
  },
  review: (sc) => [sc.T.twenty + 0.6, sc.T.melt + 0.6],
};

CLKIT.scenes.doctor = {
  prep(sc) { Object.assign(sc.T, { arth: cue('arthritis#1'), doc: cue('One doctor'), cracked: cue('cracked'), left: cue('left'), sixty: cue('sixty'), years: cue('years') }); },
  sfx(sc, S) { S('slap', sc.T.arth - 0.3); S('slap', sc.T.doc); S('pop', sc.T.cracked); S('pop', sc.T.cracked + 0.3); S('slap', sc.T.left); S('flip', sc.T.sixty - 0.3); S('stamp', sc.T.years + 0.1); },
  draw(c, sc, t) {
    const T = sc.T, doc = t >= T.doc;
    sheet(c, KN.cream, { ht: [W, 0, '#e6d9bd', 1100, 30] });
    tornStrip(c, -40, 180, 700, 160, 'news', { seed: 51, rot: -0.06 });
    if (!doc) {
      ransom(c, 'ARTHRITIS?', 540, 380, 130, { at: T.arth - 0.3, seed: 31, acc: KN.purple, maxW: 900 });
      cut(c, 'old_hands', 540, 980, { w: 900, mode: 'bw', e: enter(t, T.at + 0.05, 'up'), sh: 2 });
      if (t >= T.arth) [[250, 760], [800, 720], [900, 1160]].forEach(([x, y], i) => scrawl(c, '?', x, y, { size: 160, color: KN.red, seed: i, rot: (i - 1) * 0.2 }));
    } else {
      cut(c, 'doctor', 360, 1000, { h: 1150, mode: 'ht', e: enter(t, T.doc, 'left'), sh: 2.2 });
      if (t >= T.left) {
        label(c, 'LEFT HAND ONLY', 360, 360, 50, { e: enter(t, T.left, 'slap'), bg: KN.red, rot: -0.04 });
        mCircle(c, 250, 560, 150, 170, ez(t, T.left, T.left + 0.4), { color: KN.red, w: 12, seed: 5 });
      }
      if (t >= T.sixty - 0.4) {
        // calendar: pages flip while the year count runs up to 60
        const CX = 820, CY = 900, k = ez(t, T.sixty - 0.4, T.years + 0.3, ease.out), n = Math.round(k * 60);
        cut(c, 'calendar', CX, CY, { h: 480, e: enter(t, T.sixty - 0.4, 'right'), sh: 2, rot: 0.05 });
        if (k > 0 && k < 1) { const R = rng(Math.floor(st(t) * 12)); c.save(); c.translate(CX + R() * 200, CY - 260 - R() * 200); c.rotate(R() * 2); paper(c, SH.crect(200, 160), STICKER, { seed: Math.floor(st(t) * 12), depth: 2 }); c.restore(); }
        c.save(); c.translate(CX, CY + 40); c.rotate(0.05); c.font = `150px ${FONT.bebas}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = KN.red; c.fillText(String(n), 0, 0);
        c.font = `46px ${FONT.bebas}`; c.fillStyle = INK; c.fillText('YEARS', 0, 90); c.restore();
      }
      if (t >= T.years) headline(c, '60 YEARS', 560, 1360, 170, { e: enter(t, T.years + 0.1, 'slap'), color: STICKER, shadowCol: INK, strip: KN.purple, rot: -0.04 });
    }
  },
  review: (sc) => [sc.T.arth + 0.4, sc.T.left + 0.5, sc.T.years + 0.5],
};

CLKIT.scenes.checked = {
  prep(sc) { Object.assign(sc.T, { checked: cue('checked'), no: cue('No arthritis'), either: cue('either'), prize: cue('prize') }); },
  sfx(sc, S) { S('slap', sc.T.checked); S('slap', sc.T.checked + 0.15); S('ding', sc.T.no); S('ding', sc.T.either + 0.1); S('clunk', sc.T.prize); S('cheer', sc.T.prize + 0.1, { gain: -4 }); },
  draw(c, sc, t) {
    const T = sc.T, prize = t >= T.prize;
    sheet(c, KN.navy, { ht: [W, H, '#24345e', 1100, 30] });
    const y = prize ? 600 : 800, h = prize ? 760 : 900;
    cut(c, 'xray', 290, y, { h, border: 14, rot: -0.04, e: enter(t, T.checked, 'slap'), sh: 2, seed: 1 });
    cut(c, 'xray', 790, y, { h, border: 14, rot: 0.04, flip: true, e: enter(t, T.checked + 0.15, 'slap'), sh: 2, seed: 2 });
    label(c, 'CRACKED', 290, y - h / 2 - 10, 40, { e: enter(t, T.checked, 'slap'), bg: KN.red, rot: -0.04 });
    label(c, 'NEVER', 790, y - h / 2 - 10, 40, { e: enter(t, T.checked + 0.15, 'slap'), bg: INK, rot: 0.04 });
    mCheck(c, 290, y + 60, 120, ez(t, T.no, T.no + 0.35), { color: '#3ddc84', w: 30, seed: 1 });
    mCheck(c, 790, y + 60, 120, ez(t, T.either, T.either + 0.35), { color: '#3ddc84', w: 30, seed: 2 });
    if (t >= T.no && !prize) label(c, 'NO ARTHRITIS', 540, 1390, 60, { e: enter(t, T.no, 'slap'), bg: '#3ddc84', fg: INK, rot: -0.03 });
    if (prize) {
      const R = rng(9);
      for (let i = 0; i < 40; i++) {
        const x = R() * W, y0 = -100 - R() * 600, sp = 500 + R() * 400, yy = y0 + (st(t) - T.prize) * sp;
        c.save(); c.translate(x + Math.sin(yy * 0.01 + i) * 30, yy); c.rotate(yy * 0.01 + i);
        paper(c, SH.crect(26, 14), [KN.yellow, KN.pink, KN.mint, KN.purple, STICKER][i % 5], { seed: i, depth: 0.4, grain: false }); c.restore();
      }
      cut(c, 'trophy', 540, 1170, { h: 560, e: enter(t, T.prize, 'slap'), sh: 2.2 });
      label(c, 'HE WON A PRIZE', 540, 1440, 52, { e: enter(t, T.prize + 0.1, 'slap'), bg: KN.yellow, fg: INK, rot: 0.03 });
    }
  },
  review: (sc) => [sc.T.either + 0.5, sc.T.prize + 0.5],
};

CLKIT.scenes.end = {
  prep(sc) { Object.assign(sc.T, { crack: cue('Crack them') }); shake(sc.T.crack, 22, 0.3); flash(sc.T.crack, '#fff', 0.05); },
  sfx(sc, S) { S('slap', sc.T.at + 0.05); S('pop', sc.T.crack); },
  draw(c, sc, t) {
    const T = sc.T;
    sheet(c, KN.purple, { ht: [W, 0, '#9580ff', 1100, 30] });
    tornStrip(c, -60, 1220, 1250, 240, 'news', { seed: 3, rot: -0.07 });
    if (t >= T.crack) burst(c, 540, 820, 470, { e: enter(t, T.crack, 'slap'), fill: KN.yellow, n: 16, seed: 4, dotCol: 'rgba(123,97,255,0.5)' });
    cut(c, 'hands', 540, 860, { w: 980, e: enter(t, T.at + 0.05, 'slap'), sh: 2.2 });
    if (t < T.crack) ransom(c, 'GO ON...', 540, 270, 130, { at: T.at + 0.1, seed: 61, acc: KN.pink, maxW: 700 });
    else { mTicks(c, 540, 700, 320, 5, 1, { color: STICKER, w: 12, len: 60, spread: 0.35 }); headline(c, 'CRACK!', 540, 270, 230, { e: enter(t, T.crack, 'slap'), color: STICKER, rot: -0.06 }); }
  },
  review: (sc) => [sc.T.crack + 0.3],
};

CLKIT.warm = () => {
  for (const [id, m, b] of [['hands', 'color'], ['bones', 'color'], ['gauge', 'color'], ['mri', 'color'], ['tv', 'color'], ['clock', 'color'], ['old_hands', 'bw'],
    ['doctor', 'ht'], ['trophy', 'color'], ['scientist', 'ht'], ['calendar', 'color'], ['xray', 'color', 16], ['xray', 'color', 14]]) if (CL.img[id]) treated(id, m, b);
};
