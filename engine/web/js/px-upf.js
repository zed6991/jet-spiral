// "Your Brain on Ultra-Processed Food" (shorts/upf-brain): the UCSF depression pilot and friends as an 8-bit game.
// lab (20 players, change one thing, 4 weeks, mood drops) -> factory (ultra-processed, item get: chips, nuggets, fizzy, cereal)
// -> eat (soft/fast/tasty, hospital test, +500 kcal unnoticed) -> brain (focus bar) -> gut (lining wears, inflammation climbs)
// -> caveat (small studies, links not proof) -> end (swap one packet, player one ready?)
'use strict';

const UP_KID = (mouth) => ['..444..', '.44444.', '.f0f0f.', '.fffff.', ...mouth, '.ccccc.', 'fcccccf', '.ccccc.', '.5...5.'];
const KID_SAD = UP_KID(['.ff0ff.', '.f0f0f.']);
const KID_HAPPY = UP_KID(['.0fff0.', '.f000f.']);
const HERO = [
  '...444444...', '..44444444..', '..4ffffff4..', '..f0ff0fff..', '..f0ff0fff..', '..ffffffff..', '..ff8888ff..',
  '...ffffff...', '..cccccccc..', '.cccccccccc.', 'ff.cccccc.ff', 'ff.cccccc.ff', '...cccccc...', '...11..11...', '...11..11...', '..000..000..',
];
const HERO_CHOMP = HERO.map((r, i) => (i === 6 ? '..f000000f..' : i === 7 ? '...f0000f...' : r));
const CHIPS = ['.8888888.', '888888888', '88aaaaa88', '8aa999aa8', '8a99a99a8', '8aa999aa8', '88aaaaa88', '888888888', '888888888', '.8888888.'];
const NUGGET = ['..9999..', '.999a99.', '99a9999a', '9999a999', '.99a9999', '..99999.'];
const CAN = ['.6666.', '888888', '888888', '877778', '878878', '877778', '888888', '888888', '.6666.'];
const CEREAL = ['cccccccc', 'caaaaaac', 'ca7aa7ac', 'caaaaaac', 'cccccccc', 'c999999c', 'c9a99a9c', 'c999999c', 'c79aa97c', 'cc7777cc', 'cccccccc'];
const APPLE = ['....3...', '...33b..', '.88.888.', '88888888', '88878888', '88888888', '88888888', '.888888.', '..8..8..'];
const BRAIN = [
  '....eeeeeeee....', '..eeeeeeeeeeee..', '.eee2ee2eee2eee.', 'eee2eeee2ee2eeee', 'ee2ee2eeee2eee2e', 'eeee2ee2eeeee2ee',
  'ee2eeeee2ee2eeee', 'eeee2e2eeeee2eee', '.eeeeeeeeeeeeee.', '..eeeeeeeeeeee..', '.....eeeeee.....', '......eeee......', '.......ee.......',
];
const BRAIN_HOT = BRAIN.map((r) => r.replace(/e/g, '8').replace(/2/g, '2'));
const CLOUD = ['..666...', '.66666.6', '66666666', '.666666.'];

// ---------------------------------------------------------------- props

function upBg(c1, c2) { rect(0, 0, LW, LH, c1); for (let y = 0; y < LH; y += 8) if ((y / 8) % 2) rect(0, y, LW, 4, c2); }
function upStars(t) { for (let i = 0; i < 40; i++) px(hash(i * 3) * LW, hash(i * 7) * 400, blink(t + hash(i), 1) ? 7 : 5); }
function upBox(x, y, w, h, fill = 0, edge = 7) { rect(x, y, w, h, fill); frame(x, y, w, h, edge, 2); }
function upBar(x, y, w, k, label, col) {
  text(label, x, y, 7, 1); frame(x, y + 10, w, 12, 7); rect(x + 2, y + 12, Math.max(0, Math.round((w - 4) * clamp(k))), 8, col);
}
function upFlash(t, at) { if (t >= at && t < at + 0.12) rect(0, 0, LW, LH, 7); }
function upBurst(cx, cy, t, at, n = 22) {
  const lt = t - at; if (lt < 0 || lt > 0.8) return;
  for (let i = 0; i < n; i++) {
    const a = hash(i * 3.1 + at) * TAU, sp = 30 + hash(i * 5.7 + at) * 70, k = pstep(lt);
    rect(cx + Math.cos(a) * sp * k, cy + Math.sin(a) * sp * k, 2, 2, [10, 9, 11, 7][i % 4]);
  }
}
function itemGet(name, t, at, y = 70) {
  if (t < at || t > at + 0.9) return;
  const dy = Math.round(-clamp((t - at) / 0.3) * 6);
  text('ITEM GET!', LW / 2, y + dy, 10, 1, { align: 'center', shadow: 0 });
  text(name, LW / 2, y + 12 + dy, 7, 2, { align: 'center', shadow: 0 });
}
function factory(x, y, t) {
  rect(x, y + 40, 150, 90, 5); frame(x, y + 40, 150, 90, 0, 2);
  for (let i = 0; i < 3; i++) { rect(x + 10 + i * 46, y + 10, 16, 30, 6); for (let k = 0; k < 4; k++) { const ph = (pstep(t) * 0.7 + k * 0.25 + i * 0.13) % 1; disc(x + 18 + i * 46 + ph * 14, y + 4 - ph * 60, 3 + Math.floor(ph * 5), ph < 0.5 ? 6 : 13); } }
  for (let i = 0; i < 4; i++) rect(x + 12 + i * 34, y + 60, 20, 14, blink(t + i * 0.3, 1) ? 10 : 9);
  rect(x + 60, y + 96, 30, 34, 0); rect(x - 20, y + 130, 190, 6, 0);
  for (let i = 0; i < 10; i++) rect(x - 20 + ((i * 20 + pstep(t) * 40) % 190), y + 131, 6, 4, 6);    // conveyor
}
function hospital(x, y) {
  rect(x, y, 120, 90, 7); frame(x, y, 120, 90, 6, 2); rect(x + 48, y - 26, 24, 26, 7); frame(x + 48, y - 26, 24, 26, 6, 2);
  rect(x + 56, y - 22, 8, 18, 8); rect(x + 51, y - 17, 18, 8, 8);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) rect(x + 10 + c * 27, y + 14 + r * 30, 18, 18, 12);
  rect(x + 48, y + 62, 24, 28, 4);
}
// intestine: a zig-zag tube; wear 0..1 knocks bricks out of the lining
function gutTube(t, wear) {
  const rows = 5, top = 236, x0 = 40, x1 = 230;
  for (let r = 0; r < rows; r++) {
    const y = top + r * 30;
    rect(x0, y, x1 - x0, 18, 14);                                          // wall
    for (let i = 0; i < 19; i++) {
      const gone = hash(r * 31 + i * 7) < wear;
      rect(x0 + 2 + i * 10, y + 2, 8, 4, gone ? 2 : 15); rect(x0 + 2 + i * 10, y + 12, 8, 4, gone ? 2 : 15);
    }
    rect(x0, y + 6, x1 - x0, 6, 2);                                         // lumen
    if (r < rows - 1) { const sx = r % 2 ? x0 : x1 - 18; rect(sx, y + 18, 18, 12, 14); }
  }
}

// ---------------------------------------------------------------- scenes

PXKIT.scenes.lab = {
  prep(sc) { Object.assign(sc.T, { twenty: cue('twenty'), changed: cue('changed one thing'), food: cue('Their food'), four: cue('Four weeks'), dropped: cue('dropped') }); },
  sfx(sc, S) {
    const T = sc.T;
    S('type', T.twenty, { dur: 0.9, gain: -16 }); S('stamp', T.changed + 0.3, { gain: -12 }); S('pin', T.food, { gain: -10 });
    S('whoosh', T.four - 0.15, { gain: -12 }); S('whooshDown', T.dropped - 0.2, { gain: -11 }); S('riser', T.dropped + 0.1, { dur: 0.6, gain: -15 });
  },
  review: (sc) => [0.9, sc.T.changed + 0.6, sc.T.food + 0.4, sc.T.four + 0.5, sc.T.dropped + 0.5],
  draw(sc, t) {
    const T = sc.T, happy = t >= T.dropped + 0.15;
    upBg(1, 0);
    upBox(20, 26, 230, 44, 0, 10); text('EXPERIMENT', LW / 2, 34, 10, 2, { align: 'center' });
    const shown = Math.min(20, 1 + Math.floor(clamp((t - 0.1) / 0.8) * 20));
    text(`PLAYERS: ${String(Math.min(20, shown)).padStart(2, '0')}`, LW / 2, 54, 7, 1, { align: 'center' });
    for (let i = 0; i < shown; i++) {
      const cx = 30 + (i % 5) * 46, cy = 104 + Math.floor(i / 5) * 54;
      const bob = happy ? -Math.abs(Math.round(Math.sin(pstep(t) * 9 + i) * 3)) : 0;
      sprite(happy ? KID_HAPPY : KID_SAD, cx, cy + 8 + bob, 3);
      if (!happy) { sprite(CLOUD, cx + 2, cy - 10, 2); for (let k = 0; k < 3; k++) { const ph = (pstep(t) * 1.4 + k / 3 + hash(i)) % 1; rect(cx + 5 + k * 5, cy - 2 + ph * 10, 1, 3, 12); } }
      else if (blink(t + hash(i), 2)) text('♥', cx + 16, cy - 6, 14, 1);
    }
    if (t >= T.changed - 0.1 && t < T.four - 0.1) {
      upBox(30, 330, 210, 56, 0, 7);
      text('CHANGE 1 THING:', LW / 2, 340, 7, 1, { align: 'center' });
      if (t >= T.food - 0.05) text('FOOD', LW / 2, 356, 10, 3, { align: 'center', shadow: 2 });
    }
    if (t >= T.four - 0.1) {
      const wk = Math.min(4, 1 + Math.floor(clamp((t - T.four + 0.1) / (T.dropped - T.four)) * 4));
      upBox(30, 322, 210, 74, 0, 7);
      text(`WEEK ${wk}/4`, 40, 330, 10, 1);
      const k = t < T.dropped ? 0 : ease.out(clamp((t - T.dropped) / 0.7));
      upBar(40, 344, 190, 0.9 - 0.55 * k, 'DEPRESSION SCORE', k > 0.5 ? 11 : 8);
      if (t >= T.dropped + 0.2) text('DROPPED!', LW / 2, 378, 11, 1, { align: 'center' });
    }
    upFlash(t, T.dropped + 0.15);
  },
};

PXKIT.scenes.factory = {
  prep(sc) {
    Object.assign(sc.T, { upf: cue('Ultra-processed'), made: cue('Made in factories'), kitchen: cue('kitchen'), never: cue('never keep'),
      chips: cue('Chips'), nug: cue('Nuggets'), fizzy: cue('Fizzy'), sugary: cue('Sugary') });
  },
  sfx(sc, S) {
    const T = sc.T;
    S('stamp', T.upf, { gain: -10 }); S('zip', T.made - 0.1, { gain: -12 }); S('pin', T.made + 0.7, { gain: -14 }); S('stamp', T.never - 0.3, { gain: -14 }); S('buzz', T.kitchen + 0.2, { gain: -14 });
    [T.chips, T.nug, T.fizzy, T.sugary].forEach((x) => S('pin', x, { gain: -9 }));
  },
  review: (sc) => [sc.T.at + 0.5, sc.T.upf + 0.5, sc.T.made + 0.8, sc.T.kitchen + 0.4, sc.T.sugary + 0.7],
  draw(sc, t) {
    const T = sc.T;
    upBg(12, 12); rect(0, 300, LW, 120, 3);
    if (t < T.upf - 0.05) {
      text('WHAT DID', LW / 2, 120, 7, 3, { align: 'center', shadow: 1 }); text('THEY CUT?', LW / 2, 150, 7, 3, { align: 'center', shadow: 1 });
      if (blink(t, 3)) text('?', LW / 2, 200, 10, 6, { align: 'center', shadow: 0 });
      return;
    }
    if (t < T.chips - 0.1) {
      rainbow('ULTRA-', LW / 2, 26, 4, t); rainbow('PROCESSED', LW / 2, 60, 3, t);
      factory(60, 150, t);
      if (t >= T.kitchen - 0.4) {
        upBox(24, 98, 222, 44, 0, 8);
        text('NOT FOUND IN', LW / 2, 106, 7, 1, { align: 'center' }); text('YOUR KITCHEN', LW / 2, 120, 8, 2, { align: 'center' });
      }
      return;
    }
    // inventory
    text('INVENTORY', LW / 2, 30, 7, 3, { align: 'center', shadow: 1 });
    const items = [[CHIPS, 'CHIPS', T.chips], [NUGGET, 'NUGGETS', T.nug], [CAN, 'FIZZY', T.fizzy], [CEREAL, 'CEREAL', T.sugary]];
    items.forEach(([spr, name, at], i) => {
      const x = 22 + (i % 2) * 120, y = 124 + Math.floor(i / 2) * 128;
      upBox(x, y, 106, 112, 1, t >= at ? 10 : 6);
      if (t >= at) {
        const k = clamp((t - at) / 0.25), s = 5, w = spr[0].length * s;
        sprite(spr, x + 53 - w / 2, y + 14 + (1 - k) * 20, s);
        text(name, x + 53, y + 92, 7, 1, { align: 'center' });
        upBurst(x + 53, y + 50, t, at);
      } else text('?', x + 53, y + 46, 5, 3, { align: 'center' });
    });
    items.forEach(([, name, at]) => itemGet(name, t, at, 74));
  },
};

PXKIT.scenes.eat = {
  prep(sc) {
    Object.assign(sc.T, { soft: cue('soft'), fast: cue('fast to eat'), amazing: cue('amazing'), hosp: cue('hospital test'),
      five: cue('five hundred'), ppl: cue('people on these'), cal: cue('calories'), without: cue('without even'), noticing: cue('noticing') });
  },
  sfx(sc, S) {
    const T = sc.T;
    [T.soft, T.fast, T.amazing].forEach((x) => S('pin', x, { gain: -11 }));
    S('whoosh', T.hosp - 0.2, { gain: -12 }); S('pin', T.ppl, { gain: -13 }); S('zip', T.five - 0.3, { gain: -13 }); S('pin', T.cal, { gain: -11 }); S('pin', T.cal + 0.7, { gain: -12 }); S('type', T.five - 0.1, { dur: 1.6, gain: -14 }); S('buzz', T.noticing, { gain: -13 });
  },
  review: (sc) => [sc.T.amazing + 0.4, sc.T.hosp + 0.5, sc.T.five + 1.2, sc.T.noticing + 0.4],
  draw(sc, t) {
    const T = sc.T;
    if (t < T.hosp - 0.15) {
      upBg(2, 1);
      text('BOSS STATS', LW / 2, 28, 10, 2, { align: 'center' });
      sprite(CHIPS, 90, 70, 10);
      const stats = [['SOFT', T.soft], ['FAST TO EAT', T.fast], ['TASTE: MAX', T.amazing]];
      stats.forEach(([s, at], i) => {
        if (t < at - 0.05) return;
        const y = 196 + i * 40; upBox(30, y, 210, 30, 0, 7);
        text(s, 42, y + 8, 7, 2); text('+', 220, y + 8, 11, 2);
      });
      return;
    }
    upBg(12, 12); rect(0, 330, LW, 90, 6);
    hospital(8, 92);
    text('HOSPITAL TEST', 68, 40, 7, 1, { align: 'center', shadow: 1 });
    // hero chomps a stream of food
    const chomp = t >= T.five - 0.3 && blink(t, 4);
    sprite(chomp ? HERO_CHOMP : HERO, 150, 250, 4);
    if (t >= T.five - 0.3) {
      const foods = [CHIPS, NUGGET, CAN, CEREAL];
      for (let i = 0; i < 4; i++) { const ph = (pstep(t) * 1.2 + i / 4) % 1; sprite(foods[i], lerp(270, 186, ph), 268 + Math.sin(ph * 6) * 4, 2); }
      const n = Math.round(lerp(0, 500, ease.out(clamp((t - T.five) / 1.4))));
      upBox(140, 56, 120, 64, 0, 10);
      text('EXTRA KCAL', 200, 64, 7, 1, { align: 'center' }); text(`+${n}`, 200, 78, 10, 3, { align: 'center', shadow: 2 }); text('PER DAY', 200, 106, 6, 1, { align: 'center' });
    }
    if (t >= T.without - 0.05) {
      upBox(150, 196, 106, 36, 1, 7); text('NOTICED?', 203, 202, 7, 1, { align: 'center' });
      text(t >= T.noticing ? 'NOPE' : '...', 203, 214, t >= T.noticing ? 8 : 6, 2, { align: 'center' });
    }
  },
};

PXKIT.scenes.brain = {
  prep(sc) { Object.assign(sc.T, { people: cue('People who'), more: cue('eat more'), worse: cue('score worse'), focus: cue('focus tests') }); },
  sfx(sc, S) { const T = sc.T; S('zip', sc.T.at, { gain: -12 }); S('whooshDown', T.worse, { gain: -10 }); S('stamp', T.focus + 0.1, { gain: -12 }); },
  review: (sc) => [sc.T.at + 0.5, sc.T.more + 0.4, sc.T.focus + 0.5],
  draw(sc, t) {
    const T = sc.T;
    rect(0, 0, LW, LH, 0); upStars(t);
    text('BRAIN', LW / 2, 30, 14, 4, { align: 'center', shadow: 2 });
    const wob = Math.round(Math.sin(pstep(t) * 6) * 2);
    sprite(BRAIN, LW / 2 - 64, 80 + wob, 8);
    if (t >= T.people - 0.1) {
      upBox(20, 216, 230, 160, 1, 7);
      text('FOCUS TEST', LW / 2, 226, 10, 2, { align: 'center' });
      const k = t < T.worse ? 0 : ease.out(clamp((t - T.worse) / 0.9));
      const upf = t < T.more ? 0.2 : lerp(0.2, 0.9, ease.out(clamp((t - T.more) / 0.8)));
      upBar(34, 252, 200, upf, 'ULTRA-PROCESSED', 9);
      upBar(34, 290, 200, 0.85 - 0.45 * k, 'FOCUS', k > 0.4 ? 8 : 11);
      if (t >= T.focus) text('MORE UPF = LOWER SCORE', LW / 2, 340, 7, 1, { align: 'center' });
    }
  },
};

PXKIT.scenes.gut = {
  prep(sc) { Object.assign(sc.T, { wear: cue('wear down'), lining: cue('protective lining'), slow: cue('slow inflammation'), reaches: cue('reaches your brain') }); },
  sfx(sc, S) {
    const T = sc.T;
    S('pin', sc.T.at, { gain: -12 }); S('boom', T.wear + 0.1, { gain: -15 }); S('boom', T.lining + 0.2, { gain: -15 });
    S('riser', T.slow, { dur: T.reaches - T.slow + 0.6, gain: -14 }); S('stamp', T.reaches + 0.6, { gain: -11 });
  },
  review: (sc) => [sc.T.at + 0.5, sc.T.lining + 0.6, sc.T.reaches + 0.8],
  draw(sc, t) {
    const T = sc.T;
    rect(0, 0, LW, LH, 0);
    upBox(70, 6, 130, 22, 1, 10); text('THEORY', LW / 2, 10, 10, 2, { align: 'center' });
    const hot = t >= T.reaches + 0.5;
    sprite(hot && blink(t, 4) ? BRAIN_HOT : BRAIN, LW / 2 - 32, 40, 4);
    text('GUT', 20, 218, 15, 2);
    const wear = clamp((t - T.wear) / (T.slow - T.wear + 0.3));
    gutTube(t, wear * 0.55);
    if (t >= T.wear - 0.1 && t < T.slow) { upBox(130, 210, 120, 20, 0, 7); text('LINING -' + Math.round(wear * 55) + '%', 190, 216, 8, 1, { align: 'center' }); }
    // inflammation sparks climb from the gut to the brain
    if (t >= T.slow - 0.1) {
      const k = clamp((t - T.slow + 0.1) / (T.reaches - T.slow + 0.6));
      for (let i = 0; i < 60; i++) {
        const ph = (pstep(t) * 0.8 + hash(i * 2.7)) % 1, top = lerp(240, 92, k);
        const y = lerp(380, top, ph), x = LW / 2 + Math.sin(ph * 9 + i) * (30 - ph * 20);
        if (y > top) rect(x, y, 4, 4, i % 3 ? 8 : 9);
      }
      upBox(150, 196, 110, 36, 0, 8); text('INFLAMMATION', 205, 202, 8, 1, { align: 'center' }); text(k < 1 ? 'RISING...' : 'REACHED!', 205, 216, 7, 1, { align: 'center' });
    }
    if (hot) text('(SUSPECTED)', LW / 2, 140, 6, 1, { align: 'center' });
  },
};

PXKIT.scenes.caveat = {
  prep(sc) { Object.assign(sc.T, { small: cue('small'), links: cue('links'), proof: cue('not proof') }); },
  sfx(sc, S) { const T = sc.T; S('type', sc.T.at, { dur: T.small - sc.T.at + 0.4, gain: -16 }); S('type', T.links - 0.1, { dur: 1.2, gain: -16 }); S('stamp', T.proof, { gain: -11 }); },
  review: (sc) => [sc.T.small + 0.4, sc.T.proof + 0.5],
  draw(sc, t) {
    const T = sc.T;
    rect(0, 0, LW, LH, 1); upStars(t);
    upBox(16, 90, 238, 210, 0, 7); frame(20, 94, 230, 202, 6, 1);
    text('!! NOTICE !!', LW / 2, 108, blink(t, 2) ? 10 : 9, 2, { align: 'center' });
    const typed = (str, at, y, col, s) => { const n = Math.floor(clamp((t - at) / 0.5) * str.length); if (n > 0) text(str.slice(0, n), 34, y, col, s); };
    typed('STUDIES:', sc.T.at, 146, 7, 2);
    typed('SMALL', T.small - 0.1, 168, 9, 3);
    typed('SHOWS:', T.links - 0.25, 210, 7, 2);
    typed('LINKS', T.links, 232, 11, 3);
    if (t >= T.proof - 0.05) { text('NOT PROOF', 34, 262, 8, 3, { shadow: 2 }); }
  },
};

PXKIT.scenes.end = {
  prep(sc) {
    Object.assign(sc.T, { cheap: cue('cheap to test'), swap: cue('Swap'), real: cue('real food'), feel: cue('how you feel'),
      player: cue('Player one'), ready: cue('ready') });
  },
  sfx(sc, S) {
    const T = sc.T;
    S('pin', T.cheap, { gain: -11 }); S('whoosh', T.swap, { gain: -11 }); S('zip', T.real - 0.05, { gain: -10 });
    S('riser', T.feel - 0.2, { dur: T.player - T.feel + 0.3, gain: -15 }); S('pin', T.ready, { gain: -9 });
  },
  review: (sc) => [sc.T.cheap + 0.4, sc.T.real + 0.4, sc.T.feel + 0.3, sc.T.ready + 0.4, DURATION - 0.3],
  draw(sc, t) {
    const T = sc.T;
    rect(0, 0, LW, LH, 0); upStars(t);
    if (t < T.player - 0.1) {
      text('NEXT LEVEL', LW / 2, 30, 10, 3, { align: 'center', shadow: 2 });
      if (t >= T.cheap - 0.1) text('COST: CHEAP', LW / 2, 64, 11, 2, { align: 'center' });
      const k = clamp((t - T.real + 0.2) / 0.4);
      upBox(30, 110, 90, 100, 1, 7); upBox(150, 110, 90, 100, 1, k > 0 ? 11 : 6);
      sprite(CHIPS, 52, 128, 5); text('-1 PACKET', 75, 186, 8, 1, { align: 'center' });
      if (t >= T.swap) { const b = Math.round(Math.sin(pstep(t) * 10) * 2); text('>', LW / 2 + b, 152, 10, 3, { align: 'center' }); }
      if (k > 0) { sprite(APPLE, 175, 128 + (1 - k) * 30, 5); text('+1 REAL', 195, 186, 11, 1, { align: 'center' }); upBurst(195, 150, t, T.real); }
      if (t >= T.feel - 0.1) {
        const m = ease.out(clamp((t - T.feel) / 0.9));
        upBox(30, 246, 210, 60, 0, 7);
        upBar(44, 256, 182, lerp(0.3, 0.8, m), 'HOW DO YOU FEEL?', 14);
      }
      return;
    }
    text('PLAYER 1', LW / 2, 120, 7, 4, { align: 'center', shadow: 1 });
    sprite(KID_HAPPY, LW / 2 - 21, 180 - Math.abs(Math.round(Math.sin(pstep(t) * 8) * 6)), 6);
    if (t >= T.ready - 0.1) rainbow('READY?', LW / 2, 260, 5, t);
    if (t >= T.ready + 0.5 && blink(t, 2)) text('▶ PRESS START', LW / 2, 320, 10, 2, { align: 'center' });
    upFlash(t, T.ready - 0.1);
  },
};
