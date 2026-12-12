// Collage kit: "Spicy Food Is Lying to You". Cut-outs: man_chili, chili, glasses, tongue, bell, key, molecule, brain, scream,
// water, milk, bird, sprout, point, thermo, sunglasses; print: capsicum (Köhler's Medizinal-Pflanzen, public domain).
'use strict';

const SP = { yellow: '#f7d046', teal: '#2a9d8f', red: '#e63946', orange: '#f4a261', pink: '#ffb3c1', cream: '#f3ecdc', sky: '#a8dadc', green: '#8ab17d', navy: '#1d3557', brown: '#8a5a35' };
CLKIT.accent = SP.yellow;
const MAN = { mouth: [0.52, 0.43] };   // mouth position in the man_chili cut-out (subject fractions)

// flickering cut-paper flames (stepped): a fan of layered tongues from (x, y) pointing at angle a
function flames(c, t, x, y, a, len, spread, k, seed) {
  if (k <= 0) return;
  const f = Math.floor(st(t) * 12), half = clamp(spread / 600, 0.2, 0.75);
  c.save(); c.translate(x, y); c.rotate(a);
  [['#e63946', 1], ['#f4a261', 0.74], ['#f7d046', 0.48]].forEach(([col, s], j) => {
    const R = rng(seed + f * 17 + j), n = 9, pts = [[-20, 0]];
    for (let i = 0; i <= n * 2; i++) {
      const u = i / (n * 2) * 2 - 1, ang = u * half * s, tip = i % 2 === 1, env = Math.cos(u * Math.PI / 2);
      const r = len * s * k * (tip ? 0.55 + 0.45 * env * (0.8 + R() * 0.45) : 0.3 + 0.35 * env);
      pts.push([Math.cos(ang) * r, Math.sin(ang) * r]);
    }
    paper(c, pts, col, { seed: seed + j, depth: j ? 0.4 : 1.4, amp: 2 });
  });
  c.restore();
}
function drop(c, x, y, s, col, seed) { c.save(); c.translate(x, y); c.scale(s, s); paper(c, [[0, -40], [22, -2], [18, 18], [0, 28], [-18, 18], [-22, -2]], col, { seed, depth: 0.8, torn: 2 }); c.restore(); }

CLKIT.scenes.hook = {
  prep(sc) { Object.assign(sc.T, { man: cue('Spicy'), fire: cue('food'), isnt: cue("isn't"), hot: cue('hot#1') }); shake(sc.T.fire, 14, 0.3); },
  sfx(sc, S) { S('slap', sc.T.man); S('flame', sc.T.fire, { gain: -4 }); S('slap', sc.T.isnt); S('stamp', sc.T.hot); },
  draw(c, sc, t) {
    const T = sc.T;
    sheet(c, SP.yellow, { ht: [0, 0, '#f2b134', 1100, 30] });
    tornStrip(c, -60, 1200, 1250, 240, 'news', { seed: 3, rot: 0.08 });
    const MH = 1180, MX = 470, MY = 900;
    const mw = MH * imgW('man_chili') / imgH('man_chili'), mx = MX + (MAN.mouth[0] - 0.5) * mw, my = MY + (MAN.mouth[1] - 0.5) * MH;
    const fk = t >= T.fire ? ap(t, T.fire, 0.2) * (t >= T.hot ? 1 - ez(t, T.hot, T.hot + 0.3) : 1) : 0;
    cut(c, 'man_chili', MX, MY, { h: MH, e: enter(t, T.man, 'slap'), sh: 2 });
    flames(c, t, mx + 5, my + 15, -0.15, 560, 330, fk, 5);
    if (t >= T.isnt) {
      cut(c, 'thermo', 900, 760, { h: 760, rot: 0.08, e: enter(t, T.isnt, 'right') });
      label(c, '22°C', 900, 1220, 60, { e: enter(t, T.isnt + 0.15, 'slap'), bg: SP.teal, rot: -0.05 });
    }
    if (t >= T.hot) headline(c, "ISN'T HOT", 520, 230, 200, { e: enter(t, T.hot, 'slap'), color: SP.red, shadowCol: INK, rot: -0.05, strip: STICKER });
  },
  review: (sc) => [sc.T.fire + 0.3, sc.T.hot + 0.4],
};

CLKIT.scenes.lie = {
  prep(sc) { Object.assign(sc.T, { lying: cue('lying'), you: cue('to you') }); },
  sfx(sc, S) { S('slap', sc.T.at + 0.05); S('sly', sc.T.lying); S('pop', sc.T.lying + 0.1); S('stamp', sc.T.you); },
  draw(c, sc, t) {
    const T = sc.T;
    sheet(c, SP.teal, { ht: [W, H, '#3cb3a4', 1200, 30] });
    tornStrip(c, 500, 200, 650, 170, 'news', { seed: 9, rot: -0.08 });
    cut(c, 'chili', 540, 880, { w: 900, rot: 0.15 + wig(t, 2, 0.03), e: enter(t, T.at + 0.05, 'slap'), sh: 2.2 });
    cut(c, 'glasses', 700, 640, { w: 330, rot: -0.45, e: enter(t, T.lying, 'down'), sh: 1.4 });
    if (t >= T.you) ransom(c, 'LIAR!', 540, 1300, 190, { at: T.you, seed: 5, acc: SP.red, maxW: 760 });
  },
  review: (sc) => [sc.T.you + 0.4],
};

const BELLS = [[455, 700], [620, 715], [430, 860], [640, 870], [535, 790], [460, 1010], [615, 1020], [540, 1130]];
CLKIT.scenes.alarms = {
  prep(sc) { Object.assign(sc.T, { tongue: cue('tongue'), alarms: cue('alarms'), hot: cue('hot enough'), burn: cue('burn') }); shake(sc.T.burn, 12, 0.4); },
  sfx(sc, S) { S('slap', sc.T.tongue); for (let i = 0; i < 5; i++) S('pop', sc.T.alarms + i * 0.07, { gain: -6 }); S('flame', sc.T.hot, { gain: -8 }); S('siren', sc.T.burn); },
  draw(c, sc, t) {
    const T = sc.T, ring = t >= T.burn;
    sheet(c, ring && Math.floor(st(t) * 6) % 2 ? '#ff8fa3' : SP.pink, { ht: [W, 0, '#ff8fa3', 1100, 30] });
    cut(c, 'tongue', 540, 860, { h: 1500, e: enter(t, T.tongue, 'slap'), sh: 2 });
    BELLS.forEach(([x, y], i) => cut(c, 'bell', x, y + (ring ? Math.sin(st(t) * 30 + i) * 6 : 0), { h: 100, rot: ring ? Math.sin(st(t) * 25 + i * 2) * 0.25 : (i % 3 - 1) * 0.1, e: enter(t, T.alarms + i * 0.06, 'pop'), sh: 1.2, seed: i + 3 }));
    if (t >= T.alarms) label(c, 'TINY ALARMS', 540, 1300, 60, { e: enter(t, T.alarms, 'slap'), bg: INK, fg: SP.yellow, rot: -0.03 });
    if (t >= T.hot) flames(c, t, -60, 1350, -0.5, 420, 260, ap(t, T.hot, 0.25), 9);
    if (ring) BELLS.forEach(([x, y], i) => mTicks(c, x, y, 60, 3, 1, { color: STICKER, w: 6, len: 22, seed: i * 3 }));
  },
  review: (sc) => [sc.T.alarms + 0.6, sc.T.burn + 0.3],
};

CLKIT.scenes.key = {
  prep(sc) { Object.assign(sc.T, { chili: cue('Chili'), caps: cue('capsaicin'), fits: cue('fits'), stolen: cue('stolen'), click: cue('Click') }); shake(sc.T.click, 16, 0.3); flash(sc.T.click, '#fff', 0.05); },
  sfx(sc, S) { S('slap', sc.T.chili); S('slap', sc.T.caps); S('slap', sc.T.fits); S('sneak', sc.T.stolen - 0.3); S('keyS', sc.T.click - 0.35); S('clickS', sc.T.click); S('siren', sc.T.click + 0.1, { gain: -6 }); },
  draw(c, sc, t) {
    const T = sc.T;
    sheet(c, SP.cream, { ht: [0, H, '#e6d9bd', 1100, 30] });
    tornStrip(c, -40, 1180, 760, 230, 'news', { seed: 21, rot: 0.06 });
    cut(c, 'capsicum', 300, 560, { h: 700, rot: -0.06, border: 18, e: enter(t, T.chili, 'slap'), sh: 1.6 });
    tape(c, 300, 225, 220, 0.1, 4);
    if (t >= T.caps) {
      cut(c, 'molecule', 720, 380, { w: 560, rot: 0.1, e: enter(t, T.caps, 'right'), sh: 1.4 });
      label(c, 'CAPSAICIN', 720, 590, 56, { e: enter(t, T.caps + 0.1, 'slap'), bg: SP.red, rot: 0.04 });
    }
    // alarm bell with a keyhole; the stolen key (wearing a bandit mask) slides in and turns
    const BX = 790, BY = 1020;
    if (t >= T.fits) {
      const ring = t >= T.click;
      cut(c, 'bell', BX + (ring ? Math.sin(st(t) * 30) * 7 : 0), BY, { h: 420, e: enter(t, T.fits, 'pop'), rot: ring ? Math.sin(st(t) * 24) * 0.12 : 0, sh: 2 });
      paper(c, [...SH.circle(BX, BY - 20, 26, 20), ...[]], INK, { seed: 4, depth: 0 });
      paper(c, [[BX - 14, BY - 6], [BX + 14, BY - 6], [BX + 22, BY + 60], [BX - 22, BY + 60]], INK, { seed: 5, depth: 0 });
      const k = ez(t, T.stolen - 0.2, T.click - 0.05, ease.inOut), kx = lerp(-560, BX - 470, k), turn = t >= T.click ? 0.5 : 0;
      c.save(); c.translate(kx, BY + 10); c.rotate(turn * 0.0);
      cut(c, 'key', 0, 0, { w: 520, ax: 0.08, rot: 0, sy: t >= T.click ? 0.75 : 1, sh: 1.5, e: { s: 1, r: 0, dx: 0, dy: 0 } });
      // bandit mask on the key's bow
      c.translate(40, -5);
      paper(c, [[-50, -20], [50, -24], [56, 12], [8, 18], [0, 6], [-8, 18], [-56, 12]], INK, { seed: 77, depth: 0.8 });
      paper(c, SH.ellipse(-24, -2, 12, 7, 12), STICKER, { seed: 78, depth: 0 }); paper(c, SH.ellipse(24, -2, 12, 7, 12), STICKER, { seed: 79, depth: 0 });
      c.restore();
      if (t >= T.stolen) label(c, 'STOLEN KEY', 330, 1400, 48, { e: enter(t, T.stolen, 'slap'), bg: INK, fg: SP.yellow, rot: -0.04 });
      if (ring) { burst(c, 860, 720, 170, { e: enter(t, T.click, 'slap'), text: 'CLICK!', fill: SP.yellow, n: 12, seed: 6, size: 80 }); mTicks(c, BX, BY, 240, 5, 1, { color: SP.red, w: 9, len: 40, spread: 0.4, a0: -Math.PI / 2 }); }
    }
  },
  review: (sc) => [sc.T.caps + 0.5, sc.T.stolen + 0.4, sc.T.click + 0.3],
};

CLKIT.scenes.fire = {
  prep(sc) { Object.assign(sc.T, { brain: cue('brain'), scream: cue('screams'), fire: cue('fire#1'), sweat: cue('sweat'), red: cue('goes red'), nothing: cue('nothing') }); shake(sc.T.fire, 24, 0.4); },
  sfx(sc, S) { S('slap', sc.T.brain); S('scream', sc.T.scream); S('flame', sc.T.fire); S('slap', sc.T.sweat); S('sizzle', sc.T.red); S('buzzer', sc.T.nothing + 0.3); },
  draw(c, sc, t) {
    const T = sc.T, man = t >= T.sweat;
    sheet(c, man ? SP.orange : SP.red, { ht: [W, H, man ? '#f7b267' : '#ff6b6b', 1200, 30] });
    if (!man) {
      cut(c, 'brain', 770, 470, { h: 330, rot: 0.1, e: enter(t, T.brain, 'pop'), sh: 2 });
      cut(c, 'scream', 380, 980, { h: 1000, mode: 'ht', e: enter(t, T.scream, 'slap'), sh: 2 });
      if (t >= T.fire) {
        for (let i = 0; i < 6; i++) flames(c, t, 90 + i * 180, 1520, -Math.PI / 2, 420, 220, ap(t, T.fire + i * 0.03, 0.25), 30 + i);
        ransom(c, 'FIRE!', 700, 760, 200, { at: T.fire, seed: 15, acc: SP.yellow, maxW: 620 });
      }
    } else {
      const MH = 1160, MX = 450, MY = 920;
      cut(c, 'man_chili', MX, MY, { h: MH, e: enter(t, T.sweat, 'slap'), sh: 2 });
      const redK = ez(t, T.red, T.red + 0.5);
      if (redK > 0) cut(c, 'man_chili', MX, MY, { h: MH, mode: 'duo:#5a0010:#ff6b6b', alpha: redK * 0.55, sh: 0 });
      const R = rng(41);
      for (let i = 0; i < 7; i++) {
        const x = MX - 200 + R() * 400, y0 = MY - 420 + R() * 200, u = ((st(t) - T.sweat) * 0.9 + R()) % 1;
        drop(c, x, y0 + u * 500, 0.9, '#9bd4f5', i + 50);
      }
      if (t >= T.red) label(c, 'FACE GOES RED', 300, 300, 46, { e: enter(t, T.red, 'slap'), bg: SP.red, rot: -0.05 });
      if (t >= T.nothing) {
        cut(c, 'thermo', 985, 860, { h: 620, rot: 0.06, e: enter(t, T.nothing, 'right') });
        label(c, 'STILL 22°C', 820, 1340, 52, { e: enter(t, T.nothing + 0.2, 'slap'), bg: SP.teal, rot: 0.04 });
      }
    }
  },
  review: (sc) => [sc.T.fire + 0.3, sc.T.red + 0.6, sc.T.nothing + 0.6],
};

CLKIT.scenes.wash = {
  prep(sc) { Object.assign(sc.T, { water: cue('Water'), slide: cue('slides'), milk: cue('Milk'), better: cue('better') }); },
  sfx(sc, S) { S('slap', sc.T.water); S('splash', sc.T.water + 0.3); S('buzzer', sc.T.slide + 0.3); S('slap', sc.T.milk); S('wave', sc.T.milk + 0.25); S('pin', sc.T.better + 0.2); },
  draw(c, sc, t) {
    const T = sc.T, milk = t >= T.milk;
    sheet(c, SP.sky, { ht: [0, 0, '#c4e8ea', 1100, 30] });
    const BX = 540, BY = 1000;
    cut(c, 'bell', BX, BY, { h: 460, sh: 2, e: enter(t, T.at + 0.05, 'slap') });
    // key stuck in the bell until the milk carries it away
    const wash = ez(t, T.milk + 0.25, T.better + 0.2, ease.in);
    cut(c, 'key', BX - 470 - wash * 200, BY + wash * 700, { w: 480, ax: 0.08, rot: wash * 1.5, sh: 1.5, sy: 0.75 });
    if (!milk) {
      cut(c, 'water', 280, 380, { h: 520, rot: lerp(0, -1.9, ez(t, T.water, T.water + 0.3)), e: enter(t, T.water, 'left'), sh: 1.6 });
      if (t >= T.water + 0.25) {
        const R = rng(7);
        for (let i = 0; i < 10; i++) {
          const u = clamp((st(t) - T.water - 0.25 - i * 0.08) * 1.2);
          if (u <= 0) continue;
          const hit = Math.min(u, 0.45), x = 420 + R() * 260 + Math.max(0, u - 0.45) * (R() < 0.5 ? -500 : 500), y = 480 + hit * 900 + Math.max(0, u - 0.45) * 700;
          drop(c, x, y, 0.8, '#4ea8de', i + 20);
        }
      }
      if (t >= T.slide) { mX(c, 280, 380, 150, ez(t, T.slide, T.slide + 0.3), { color: SP.red, w: 22 }); label(c, 'WATER', 280, 640, 50, { e: enter(t, T.slide, 'slap'), bg: SP.red }); }
    } else {
      cut(c, 'milk', 800, 380, { h: 560, rot: lerp(0, 1.9, ez(t, T.milk, T.milk + 0.3)), e: enter(t, T.milk, 'right'), sh: 1.6 });
      const wk = ez(t, T.milk + 0.2, T.better + 0.4, ease.out);
      if (wk > 0) {  // a white paper wave sweeping down-left across the bell
        const R = rng(9), pts = [];
        const cx = lerp(900, 200, wk), cy = lerp(500, 1300, wk);
        for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; pts.push([cx + Math.cos(a) * 330 * (0.8 + R() * 0.4), cy + Math.sin(a) * 200 * (0.8 + R() * 0.4)]); }
        paper(c, pts, STICKER, { seed: 33, depth: 2, torn: 4, amp: 6 });
      }
      if (t >= T.better) { mCheck(c, 830, 760, 70, ez(t, T.better, T.better + 0.3), { color: '#2a9d4f', w: 22 }); label(c, 'MILK', 830, 870, 54, { e: enter(t, T.better, 'slap'), bg: '#2a9d4f' }); }
    }
  },
  review: (sc) => [sc.T.slide + 0.4, sc.T.better + 0.4],
};

CLKIT.scenes.birds = {
  prep(sc) { Object.assign(sc.T, { twist: cue('twist'), bird: cue('Birds#1'), feel: cue("can't feel"), all: cue('at all'), wants: cue('wants'), eat: cue('eat'), dropT: cue('drop'), far: cue('far away') }); },
  sfx(sc, S) { S('stamp', sc.T.twist); S('chirp', sc.T.bird); S('pop', sc.T.feel); S('munch', sc.T.eat); S('flap', sc.T.dropT); S('popS', sc.T.dropT + 0.5); S('popS', sc.T.dropT + 0.8); S('popS', sc.T.dropT + 1.1); },
  draw(c, sc, t) {
    const T = sc.T, fly = t >= T.dropT;
    sheet(c, '#bfe3f0', { ht: [W, 0, '#e4f4fa', 1100, 30] });
    tornStrip(c, -60, 1300, 1200, 300, SP.green, { seed: 61, rot: 0.02 });
    tornStrip(c, -60, 1390, 1200, 300, SP.brown, { seed: 62, rot: -0.02 });
    ransom(c, 'THE TWIST', 540, 190, 120, { at: T.twist - 0.1, seed: 33, acc: SP.red, maxW: 760 });
    // the bird: perched, then flies across dropping seeds that sprout
    const fk = ez(t, T.dropT, T.far + 0.5, ease.inOut), bx = fly ? lerp(400, 1300, fk) : 420, by = fly ? lerp(800, 380, fk) + Math.sin(st(t) * 14) * 20 : 800;
    cut(c, 'bird', bx, by, { h: 560, e: enter(t, T.bird, 'slap'), rot: fly ? -0.15 : 0, sh: 2 });
    if (t >= T.feel && !fly) cut(c, 'sunglasses', bx + 90, by - 150, { w: 240, rot: -0.12, e: enter(t, T.feel, 'down'), sh: 1 });
    if (t >= T.all && !fly) label(c, 'NO BURN', 540, 400, 56, { e: enter(t, T.all, 'slap'), bg: INK, fg: SP.yellow, rot: 0.05 });
    if (t >= T.eat && !fly) scrawl(c, 'nom!', 760, 860, { size: 100, rot: 0.15, seed: 6, color: SP.red });
    if (fly) {
      for (let i = 0; i < 3; i++) {
        const td = T.dropT + 0.3 * (i + 1), x = lerp(400, 1300, ez(td, T.dropT, T.far + 0.5, ease.inOut)) - 40;
        if (t < td) continue;
        const u = ez(t, td, td + 0.4, ease.in), gy = 1360;
        if (u < 1) paper(c, SH.ellipse(x, lerp(by + 100, gy, u), 12, 8, 10), STICKER, { seed: i + 90, depth: 0.6 });
        else cut(c, 'sprout', x, gy + 30, { h: 260, ay: 1, e: enter(t, td + 0.4, 'pop'), seed: i + 11 });
      }
      if (t >= T.far) label(c, 'SEEDS GO FAR', 540, 400, 50, { e: enter(t, T.far, 'slap'), bg: INK, fg: SP.yellow, rot: -0.03 });
    }
  },
  review: (sc) => [sc.T.all + 0.4, sc.T.far + 0.5],
};

CLKIT.scenes.end = {
  prep(sc) { Object.assign(sc.T, { them: cue('them'), meant: cue('It was meant'), you: cue('for you') }); shake(sc.T.you + 0.1, 12, 0.25); },
  sfx(sc, S) { S('flap', sc.T.at + 0.1); S('slap', sc.T.meant + 0.1); S('stamp', sc.T.you + 0.1); },
  draw(c, sc, t) {
    const T = sc.T, you = t >= T.meant;
    sheet(c, SP.yellow, { ht: [0, 0, '#f2b134', 1100, 30] });
    tornStrip(c, -60, 1200, 1250, 240, 'news', { seed: 3, rot: 0.08 });
    if (!you) {
      const k = ez(t, T.at, T.them + 0.4);
      cut(c, 'bird', lerp(300, 1250, k), lerp(900, 200, k), { h: 420, rot: -0.2, sh: 2 });
      ransom(c, 'NOT FOR BIRDS', 540, 260, 100, { at: T.at + 0.2, seed: 41, acc: SP.teal, maxW: 900 });
    } else {
      cut(c, 'point', 540, 860, { h: 980, e: enter(t, T.meant + 0.1, 'slap'), sh: 2.4 });
      if (t >= T.you) ransom(c, 'YOU.', 540, 230, 200, { at: T.you + 0.1, seed: 43, acc: SP.red, maxW: 560 });
    }
  },
  review: (sc) => [sc.T.at + 0.6, sc.T.you + 0.5],
};

CLKIT.warm = () => {
  for (const [id, m, b] of [['man_chili', 'color'], ['chili', 'color'], ['glasses', 'color'], ['tongue', 'color'], ['bell', 'color'], ['key', 'color'], ['molecule', 'color'],
    ['brain', 'color'], ['scream', 'ht'], ['water', 'color'], ['milk', 'color'], ['bird', 'color'], ['sprout', 'color'], ['point', 'color'], ['thermo', 'color'], ['sunglasses', 'color'], ['capsicum', 'color', 18]]) if (CL.img[id]) treated(id, m, b);
};
