// "5,127 Failures" (shorts/dyson-5127): James Dyson's vacuum as an 8-bit game.
// workshop -> fails (1, 10, 100, debt, wife's art, years) -> count (a wall of failed prototypes to 5,126) -> win (5,127 works)
// -> market (UK shops say no, Japan first, 1993 at home) -> top (best-seller in 18 months) -> reveal -> end (game over? continue)
'use strict';

const DYSON = [
  '.....6666.......', '....677776......', '...67777776.....', '...6ffffff6.....', '...f000f000.....', '...f0c0f0c0.....',
  '...f000f000.....', '...ffffffff.....', '....ff22ff......', '.....ffff.......', '....cccccc......', '...cccccccc.....',
  '..cc.cccc.cc....', '..ff.cccc.ff....', '.....cccc.......', '.....5555.......', '.....5..5.......', '.....5..5.......', '....00..00......',
];
const DYSON_HAPPY = DYSON.map((r, i) => (i === 8 ? '....f2222f......' : i === 12 ? '.cc..cccc..cc...' : i === 13 ? 'ff...cccc...ff..' : r));
const DYSON_DAZED = DYSON.map((r, i) => (i === 8 ? '.....f22f.......' : r));
const EASEL = [
  '..4444444444..', '..4cc8899bb4..', '..4c8899abb4..', '..4889aab3e4..', '..499abb3ee4..', '..4ab33eedd4..', '..4444444444..',
  '....4....4....', '...4......4...', '..4........4..', '.4..........4.',
];
const PLANE = ['......7.........', '.....77.........', '777777777777766.', '.7777777777777766', '.....777........', '......7.........'];
const TROPHY = ['.aaaaaaaaaa.', 'a.aaaaaaaa.a', 'a.aaa9aaaa.a', '.aaaa9aaaaa.', '..aaaaaaaa..', '...aaaaaa...', '....aaaa....', '.....aa.....', '.....aa.....', '...999999...', '..99999999..'];
const HEART = ['.88.88.', '8888888', '8888888', '.88888.', '..888..', '...8...'];
const COIN = ['.aaa.', 'aa9aa', 'a9a9a', 'aa9aa', '.aaa.'];

// ---------------------------------------------------------------- props

function garage(t) {
  rect(0, 0, LW, 340, 1);
  for (let y = 26; y < 340; y += 12) { rect(0, y, LW, 1, 0); for (let x = ((y / 12) % 2) * 12; x < LW; x += 24) rect(x, y, 1, 12, 0); }
  rect(176, 120, 70, 56, 12); frame(176, 120, 70, 56, 6, 2); rect(210, 120, 2, 56, 6); rect(176, 147, 70, 2, 6);
  disc(228, 136, 5, 10);                                                     // sun through the window
  rect(0, 340, LW, 140, 5); for (let x = 0; x < LW; x += 18) rect(x, 340, 1, 60, 0);
  rect(0, 336, LW, 6, 4);
}
function bench() { rect(6, 302, 258, 10, 4); rect(6, 312, 258, 2, 0); rect(16, 314, 8, 26, 4); rect(246, 314, 8, 26, 4); }
function oldVac(x, y, t, puff) {   // bag vacuum
  rect(x + 10, y, 3, 42, 6); rect(x + 9, y, 5, 4, 0);
  disc(x + 12, y + 46, 12, 6); disc(x + 12, y + 40, 9, 6); rect(x + 4, y + 52, 18, 3, 5);
  rect(x, y + 56, 26, 8, 13); disc(x + 4, y + 66, 3, 0); disc(x + 22, y + 66, 3, 0);
  if (puff) for (let i = 0; i < 10; i++) {
    const ph = (pstep(t) * 0.9 + hash(i * 7.3)) % 1, r = 2 + Math.floor(ph * 6);
    disc(x - 6 - ph * 50 + hash(i) * 10, y + 50 - ph * 70 - hash(i * 3) * 20, r, ph < 0.5 ? 6 : 5);
  }
}
// a prototype vacuum; u = unit pixel size; build 0..1 drops parts in; swirl > 0 animates the cyclone
function proto(x, y, u, body, t, build = 1, swirl = 0) {
  const R = (a, b, w, h, col, k) => { if (build >= k) rect(x + a * u, y + b * u - (build < k + 0.15 ? (k + 0.15 - build) * 60 : 0), w * u, h * u, col); };
  R(5, 0, 1, 2, 0, 0.0); R(5, 2, 1, 9, 6, 0.0);
  R(2, 10, 8, 9, body, 0.3);
  R(3, 11, 6, 6, swirl > 0 ? 12 : 7, 0.45);
  R(1, 18, 10, 3, 5, 0.6);
  if (build >= 0.8) { disc(x + 2 * u, y + 21 * u, Math.max(1, u), 0); disc(x + 10 * u, y + 21 * u, Math.max(1, u), 0); }
  if (swirl > 0) for (let k = 0; k < 18; k++) {
    const h = (k / 18), ang = pstep(t) * 16 + k * 1.3, rr = (1 - h * 0.7) * 2.6 * u;
    px(x + 6 * u + Math.cos(ang) * rr, y + 11.5 * u + h * 5 * u, k % 3 ? 7 : 5);
  }
}
function explode(cx, cy, t, at, n = 26) {
  const lt = t - at; if (lt < 0 || lt > 0.9) return;
  for (let i = 0; i < n; i++) {
    const a = hash(i * 3.1 + at) * TAU, sp = 40 + hash(i * 5.7 + at) * 90, k = pstep(lt);
    const x = cx + Math.cos(a) * sp * k, y = cy + Math.sin(a) * sp * k + 60 * k * k, s = Math.max(1, Math.round(4 - k * 4));
    rect(x, y, s, s, [8, 9, 10, 7][i % 4]);
  }
  if (lt < 0.12) disc(cx, cy, 14, 7);
}
function failText(t, at, y = 120) {
  if (t < at || t > at + 1.0) return;
  const sh = t < at + 0.25 ? Math.round(Math.sin(t * 90) * 3) : 0;
  text('FAILED', LW / 2 + sh, y, 8, 5, { align: 'center', shadow: 0 });
}
function hud(proto_, year, money, t) {
  rect(0, 0, LW, 26, 0); rect(0, 26, LW, 2, 7);
  text('PROTO', 6, 4, 6); text(String(Math.floor(proto_)).padStart(4, '0'), 6, 14, 10);
  text('YEAR', 112, 4, 6); text(String(year), 112, 14, 7);
  text('$', 190, 9, 10); frame(200, 8, 64, 11, 7); rect(202, 10, Math.max(0, Math.round(60 * money)), 7, money < 0.25 ? (blink(t, 4) ? 8 : 2) : 11);
}
function confetti(t, at, n = 60) {
  const lt = t - at; if (lt < 0) return;
  for (let i = 0; i < n; i++) { const x = (hash(i * 1.7) * LW + Math.sin(lt * 3 + i) * 8) % LW, y = -10 + ((pstep(lt) * (60 + hash(i * 9) * 80) + hash(i * 4) * 300) % 420); rect(x, y, 2, 3, [8, 9, 10, 11, 12, 14][i % 6]); }
}
function spotlight(cx, cy) { for (let r = 150; r > 0; r -= 10) disc(cx, cy, r, r > 110 ? 0 : r > 70 ? 1 : 1); }
function shop(x, y, col, no) {
  rect(x, y, 70, 80, 6); rect(x, y - 14, 70, 14, col); for (let i = 0; i < 70; i += 10) rect(x + i, y - 14, 5, 14, 7);
  rect(x + 24, y + 40, 22, 40, 4); rect(x + 6, y + 14, 16, 16, 12); rect(x + 48, y + 14, 16, 16, 12);
  if (no) { rect(x + 8, y + 20, 54, 26, 8); frame(x + 8, y + 20, 54, 26, 7); text('NO', x + 35, y + 26, 7, 2, { align: 'center' }); }
}
function ukFlag(x, y, w, h) {
  rect(x, y, w, h, 1); line(x, y, x + w, y + h, 7); line(x + w, y, x, y + h, 7); line(x + 1, y, x + w + 1, y + h, 8); line(x + w - 1, y, x - 1, y + h, 8);
  rect(x, y + h / 2 - 5, w, 10, 7); rect(x + w / 2 - 5, y, 10, h, 7); rect(x, y + h / 2 - 3, w, 6, 8); rect(x + w / 2 - 3, y, 6, h, 8);
}
const flash = (t, at) => t >= at && t < at + 0.14 && rect(0, 0, LW, LH, 7);

// ---------------------------------------------------------------- scenes

PXKIT.scenes.workshop = {
  prep(sc) { Object.assign(sc.T, { furious: cue('furious'), suction: cue('losing suction'), decided: cue('decided'), better: cue('better one') }); },
  sfx(sc, S) { const T = sc.T; S('stamp', T.furious, { gain: -14 }); S('whooshDown', T.suction, { gain: -11 }); S('riser', T.decided, { dur: T.better - T.decided + 0.2, gain: -15 }); S('pin', T.better + 0.15, { gain: -10 }); },
  review: (sc) => [0.7, sc.T.furious + 0.4, sc.T.suction + 0.5, sc.T.better + 0.4],
  draw(sc, t) {
    const T = sc.T;
    garage(t); bench();
    const angry = t >= T.furious - 0.1 && t < T.better;
    sprite(t >= T.better ? DYSON_HAPPY : DYSON, 30, 226 + (angry && blink(t, 6) ? -2 : 0), 4);
    if (angry) text('!!', 82, 206, 8, 3, { shadow: 0 });
    oldVac(176, 236, t, t > 0.4);
    // title card
    if (t < T.furious + 0.4) { rect(36, 40, 198, 50, 0); frame(36, 40, 198, 50, 10, 2); text('1979', LW / 2, 52, 10, 4, { align: 'center', shadow: 2 }); }
    if (t >= T.suction - 0.3) {
      const k = clamp((t - T.suction + 0.2) / 1.0); rect(150, 140, 110, 34, 0); frame(150, 140, 110, 34, 7);
      text('SUCTION', 205, 146, 7, 1, { align: 'center' }); frame(158, 158, 94, 10, 6); rect(160, 160, Math.round(90 * (1 - 0.85 * k)), 6, k > 0.6 ? 8 : 11);
    }
    if (t >= T.better - 0.1) {
      const b = Math.round(Math.sin(pstep(t) * 10) * 2); disc(62, 196 + b, 11, 10); rect(57, 208 + b, 10, 6, 6);
      rect(30, 40, 210, 40, 1); frame(30, 40, 210, 40, 10, 2); text('NEW QUEST!', LW / 2, 46, 10, 2, { align: 'center' }); text('BUILD A BETTER ONE', LW / 2, 66, 7, 1, { align: 'center' });
    }
  },
};

PXKIT.scenes.fails = {
  prep(sc) {
    Object.assign(sc.T, { f1: cue('failed'), p10: cue('Prototype ten'), f10: cue('failed#2'), p100: cue('Prototype one hundred'), f100: cue('failed#3'),
      debt: cue('deep into debt'), wife: cue("wife's"), afloat: cue('afloat'), year: cue('Year after'), kept: cue('kept going') });
  },
  sfx(sc, S) {
    const T = sc.T;
    [T.f1, T.f10, T.f100].forEach((x) => { S('boom', x - 0.05, { gain: -10 }); S('buzz', x + 0.25, { gain: -12 }); });
    S('stamp', T.debt, { gain: -11 }); S('pin', T.afloat - 0.4, { gain: -12 }); S('pin', T.afloat, { gain: -12 });
    S('type', T.year, { dur: 1.9, gain: -15 });
  },
  review: (sc) => [sc.T.f1 + 0.3, sc.T.f10 + 0.3, sc.T.f100 + 0.3, sc.T.debt + 0.3, sc.T.afloat, sc.T.kept],
  draw(sc, t) {
    const T = sc.T;
    garage(t); bench();
    let n = 1, at = sc.T.at, fail = T.f1;
    if (t >= T.p10 - 0.1) { n = 10; at = T.p10 - 0.1; fail = T.f10; }
    if (t >= T.p100 - 0.1) { n = 100; at = T.p100 - 0.1; fail = T.f100; }
    const yearsK = clamp((t - T.year) / (T.kept + 0.6 - T.year));
    if (t >= T.year) n = Math.round(100 + 1900 * ease.in(yearsK));
    const year = t < T.year ? 1979 : 1980 + Math.floor(4.99 * yearsK);
    const money = t < T.debt - 0.8 ? lerp(1, 0.6, clamp((t - sc.T.at) / 6)) : t < T.wife ? lerp(0.6, 0.06, clamp((t - T.debt + 0.8) / 1.4)) : lerp(0.06, 0.3, clamp((t - T.afloat + 0.6) / 1.2)) - (t > T.year ? 0.2 * yearsK : 0);
    // scrap pile grows with every failure
    const scrap = Math.min(30, Math.floor(Math.log2(n + 1) * 3));
    for (let i = 0; i < scrap; i++) rect(150 + hash(i) * 110, 326 - hash(i * 3) * 8, 4 + hash(i * 5) * 6, 3 + hash(i * 7) * 4, [5, 6, 13, 8][i % 4]);
    sprite(t > T.f1 + 0.3 ? DYSON_DAZED : DYSON, 18, 226, 4);
    if (t < T.year) {
      const build = clamp((t - at) / 0.8), alive = t < fail;
      if (alive) proto(110, 192 + (t > fail - 0.35 ? Math.round(Math.sin(t * 80) * 2) : 0), 5, [8, 12, 11][[1, 10, 100].indexOf(n)] ?? 8, t, build);
      explode(140, 250, t, fail); failText(t, fail, 104);
    } else {
      const cyc = (t - T.year) * (2 + 6 * yearsK), k = cyc % 1;
      if (k < 0.7) proto(110, 192, 5, [8, 12, 11, 14, 9][Math.floor(cyc) % 5], t, clamp(k / 0.4));
      else explode(140, 250, t, t - (k - 0.7) * (1 / (2 + 6 * yearsK)), 16);
      for (let i = 0; i < 3; i++) { const yy = 60 + ((pstep(t) * 50 + i * 40) % 120); rect(196, yy, 40, 30, 7); frame(196, yy, 40, 30, 5); text(String(1980 + ((Math.floor(t * 3) + i) % 5)), 216, yy + 11, 1, 1, { align: 'center' }); }
    }
    if (t >= T.debt - 0.3 && t < T.wife) {
      for (let i = 0; i < 6; i++) { const k = clamp((t - T.debt + 0.3 - i * 0.12) / 0.7); sprite(COIN, 220 + i * 6, 30 + k * 280, 2); }
      if (blink(t, 4)) { rect(70, 60, 130, 34, 8); text('DEBT!', LW / 2, 66, 7, 3, { align: 'center' }); }
    }
    if (t >= T.wife - 0.1 && t < T.year + 0.3) {
      sprite(EASEL, 180, 186, 5);
      for (let i = 0; i < 5; i++) { const k = ((pstep(t) - T.wife) * 0.8 + i * 0.2) % 1; sprite(i % 2 ? HEART : COIN, 210 + Math.sin(i * 2 + t * 3) * 10, 140 - k * 110, 2); }
      rect(40, 60, 190, 26, 0); text("WIFE'S ART: +$", LW / 2, 69, 11, 1, { align: 'center' });
    }
    hud(n, year, clamp(money), t);
  },
};

PXKIT.scenes.count = {
  prep(sc) { Object.assign(sc.T, { five: cue('five thousand'), six: cue('twenty-six'), work: cue("didn't work") }); },
  sfx(sc, S) { const T = sc.T; S('type', sc.T.at, { dur: T.work - sc.T.at, gain: -14 }); S('buzz', T.work, { gain: -9 }); },
  review: (sc) => [sc.T.five + 0.4, sc.T.work + 0.4],
  draw(sc, t, lt) {
    const T = sc.T;
    rect(0, 0, LW, LH, 1);
    const total = 9 * 16, shown = Math.min(total, Math.floor(clamp((t - sc.T.at) / (T.work - sc.T.at)) * total));
    for (let i = 0; i < shown; i++) {
      const cx = 8 + (i % 9) * 29, cy = 34 + Math.floor(i / 9) * 23;
      proto(cx, cy, 1, [8, 12, 11, 14, 9][i % 5], t);
      line(cx, cy + 2, cx + 12, cy + 20, 8); line(cx + 12, cy + 2, cx, cy + 20, 8);
    }
    const n = Math.round(lerp(2000, 5126, ease.out(clamp((t - sc.T.at) / (T.six + 0.4 - sc.T.at)))));
    rect(18, 168, 234, 86, 0); frame(18, 168, 234, 86, 7, 2);
    text(n.toLocaleString('en-US'), LW / 2, 182, 10, 6, { align: 'center', shadow: 2 });
    text(t >= T.work ? 'FAILED' : 'PROTOTYPES', LW / 2, 236, t >= T.work ? 8 : 7, 2, { align: 'center' });
  },
};

PXKIT.scenes.win = {
  prep(sc) { Object.assign(sc.T, { seven: cue('twenty-seven'), did: cue('did') }); },
  sfx(sc, S) { const T = sc.T; S('riser', T.seven - 1.0, { dur: T.did - T.seven + 1.0, gain: -13 }); S('zip', T.did - 0.02, { gain: -9 }); S('pin', T.did + 0.2, { gain: -10 }); },
  review: (sc) => [sc.T.seven, sc.T.did + 0.5],
  draw(sc, t) {
    const T = sc.T, ok = t >= T.did;
    rect(0, 0, LW, LH, 0); spotlight(LW / 2, 250);
    rect(0, 330, LW, 150, 5);
    if (!ok || blink(t, 3)) text('PROTOTYPE', LW / 2, 44, 7, 2, { align: 'center' });
    text('#5,127', LW / 2, 66, 10, 4, { align: 'center', shadow: 2 });
    const shake = !ok && t > T.seven - 0.4 ? Math.round(Math.sin(t * 70) * 2) : 0;
    proto(84 + shake, 170, 8, 9, t, 1, ok ? 1 : 0);
    rect(150, 316, 4, 4, ok ? 11 : (blink(t, 5) ? 8 : 2));          // power LED
    if (ok) {
      for (let i = 0; i < 24; i++) { const k = (pstep(t) * 1.6 + hash(i * 2.3)) % 1; px(lerp(10 + hash(i) * 250, 132, k), lerp(330 + hash(i * 4) * 40, 300, k), 6); }
      rainbow('SUCCESS!', LW / 2, 104, 4, t); confetti(t, T.did);
      sprite(DYSON_HAPPY, 196, 262 - Math.abs(Math.round(Math.sin(pstep(t) * 9) * 8)), 3);
    } else sprite(DYSON, 196, 262, 3);
    flash(t, T.did);
  },
};

PXKIT.scenes.market = {
  prep(sc) { Object.assign(sc.T, { still: cue('still'), wouldnt: cue("wouldn't"), sell: cue('sell it'), japan: cue('Japan'), dollars: cue('two thousand dollars'), y93: cue('1993'), home: cue('at home') }); },
  sfx(sc, S) { const T = sc.T; [T.still, T.wouldnt, T.sell].forEach((x) => S('stamp', x, { gain: -11 })); S('whoosh', T.japan - 0.4, { gain: -12 }); S('pin', T.dollars, { gain: -11 }); S('pin', T.y93, { gain: -11 }); },
  review: (sc) => [sc.T.sell + 0.4, sc.T.dollars + 0.5, sc.T.home],
  draw(sc, t) {
    const T = sc.T;
    rect(0, 0, LW, LH, 12); rect(0, 300, LW, 180, 3);
    if (t < T.japan - 0.5) {
      text('UK SHOPS', LW / 2, 50, 7, 3, { align: 'center', shadow: 1 });
      shop(14, 200, 8, t >= T.still); shop(100, 200, 11, t >= T.wouldnt); shop(186, 200, 9, t >= T.sell);
    } else if (t < T.y93 - 0.2) {
      rect(150, 120, 110, 74, 7); frame(150, 120, 110, 74, 6); disc(205, 157, 22, 8);       // Japan
      text('JAPAN', 205, 204, 7, 2, { align: 'center', shadow: 1 });
      const k = clamp((t - T.japan + 0.5) / 1.3); sprite(PLANE, lerp(-40, 120, ease.out(k)), 90 - Math.sin(k * 3) * 10, 3);
      if (t >= T.dollars - 0.1) { rect(40, 236, 120, 40, 10); frame(40, 236, 120, 40, 0, 2); disc(50, 256, 4, 0); text('$2,000', 104, 248, 0, 2, { align: 'center' }); text('~ PRICE', 100, 282, 1, 1, { align: 'center' }); }
      text('G-FORCE', 100, 60, 14, 2, { align: 'center', shadow: 1 });
    } else {
      ukFlag(55, 110, 160, 96);
      text('1993', LW / 2, 230, 10, 5, { align: 'center', shadow: 0 });
      if (t >= T.home - 0.1) text('BACK HOME', LW / 2, 280, 7, 2, { align: 'center', shadow: 1 });
    }
  },
};

PXKIT.scenes.top = {
  prep(sc) { Object.assign(sc.T, { months: cue('eighteen months'), best: cue('best-selling'), britain: cue('Britain') }); },
  sfx(sc, S) { const T = sc.T; S('type', sc.T.at, { dur: T.best - sc.T.at, gain: -16 }); S('pin', T.best, { gain: -9 }); },
  review: (sc) => [sc.T.months + 0.6, sc.T.britain + 0.4],
  draw(sc, t) {
    const T = sc.T;
    rect(0, 0, LW, LH, 1);
    const m = Math.min(18, 1 + Math.floor(clamp((t - sc.T.at) / (T.best - sc.T.at - 0.1)) * 18));
    text('MONTH ' + String(m).padStart(2, '0'), LW / 2, 40, 7, 2, { align: 'center' });
    rect(20, 330, 230, 2, 7);
    for (let i = 0; i < m; i++) { const h = Math.round(12 + Math.pow(i / 17, 1.6) * 200); rect(22 + i * 12.6, 330 - h, 10, h, i === 17 ? 10 : 12); }
    if (t >= T.best) {
      const s = 4; sprite(TROPHY, LW / 2 - 6 * s, 70, s); text('#1', LW / 2, 84, 0, 2, { align: 'center' });
      rect(30, 124 + 44, 210, 40, 0); frame(30, 168, 210, 40, 10, 2); text('BEST-SELLER', LW / 2, 174, 10, 2, { align: 'center' }); text('IN BRITAIN', LW / 2, 192, 7, 1, { align: 'center' });
      confetti(t, T.best, 40);
    }
  },
};

PXKIT.scenes.reveal = {
  prep(sc) { Object.assign(sc.T, { james: cue('James'), learned: cue('learned'), every: cue('every single failure') }); },
  sfx(sc, S) { const T = sc.T; S('pin', T.james, { gain: -10 }); S('pin', T.every, { gain: -12 }); S('pin', T.every + 0.5, { gain: -12 }); },
  review: (sc) => [sc.T.james + 0.6, sc.T.every + 0.9],
  draw(sc, t) {
    const T = sc.T;
    rect(0, 0, LW, LH, 0);
    for (let i = 0; i < 40; i++) px(hash(i * 3) * LW, hash(i * 7) * 300, blink(t + hash(i), 1) ? 7 : 5);
    text('PLAYER 1', LW / 2, 40, 6, 2, { align: 'center' });
    if (t >= T.james - 0.15) { text('JAMES', LW / 2, 64, 10, 4, { align: 'center', shadow: 2 }); text('DYSON', LW / 2, 98, 10, 4, { align: 'center', shadow: 2 }); }
    sprite(DYSON_HAPPY, 40, 160, 4); proto(150, 150, 4, 9, t, 1, 1);
    if (t >= T.learned - 0.1) {
      rect(20, 260, 230, 70, 1); frame(20, 260, 230, 70, 7, 2);
      text('FAILURES', 32, 274, 7, 2); text('5126', 238, 274, 8, 2, { align: 'right' });
      if (t >= T.every + 0.3) { text('LESSONS', 32, 300, 7, 2); text('5126', 238, 300, 11, 2, { align: 'right' }); }
    }
  },
};

PXKIT.scenes.end = {
  prep(sc) { Object.assign(sc.T, { fail: cue('fail'), game: cue('game over'), proto2: cue('prototype two') }); },
  sfx(sc, S) { const T = sc.T; S('boom', T.fail, { gain: -14 }); S('buzz', T.game, { gain: -8 }); S('stamp', T.proto2 - 0.25, { gain: -12 }); S('pin', T.proto2 + 0.1, { gain: -9 }); },
  review: (sc) => [sc.T.game + 0.6, sc.T.proto2 + 0.6, DURATION - 0.3],
  draw(sc, t) {
    const T = sc.T;
    rect(0, 0, LW, LH, 0);
    const sh = t >= T.fail && t < T.fail + 0.3 ? Math.round(Math.sin(t * 80) * 3) : 0;
    if (t < T.game - 0.1) { explode(LW / 2, 200, t, T.fail, 30); proto(110 + sh, 160, 4, 8, t, t < T.fail ? 1 : 0); }
    if (t >= T.game - 0.1) {
      const crossed = t >= T.proto2 - 0.3;
      text('GAME', LW / 2 + sh, 120, crossed ? 2 : 8, 6, { align: 'center', shadow: crossed ? null : 2 });
      text('OVER', LW / 2 + sh, 170, crossed ? 2 : 8, 6, { align: 'center', shadow: crossed ? null : 2 });
      if (crossed) { for (let k = -1; k <= 1; k++) line(30, 140 + k, 240, 200 + k, 7); }
    }
    if (t >= T.proto2 - 0.1) {
      text('CONTINUE?', LW / 2, 236, 7, 3, { align: 'center' });
      if (t < T.proto2 + 0.8 || blink(t, 2)) text('▶ PROTOTYPE 2', LW / 2, 276, 10, 2, { align: 'center' });
      flash(t, T.proto2 - 0.1);
    }
  },
};
