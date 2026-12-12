// "How Does an Airbag Know You Crashed?" (shorts/airbag-30ms): the crash sensor and inflator as an 8-bit game.
// hook (30 ms timer vs a blink) -> question (car on the road) -> chip (mass on springs) -> test (brake: nothing; crash: fire)
// -> charge (spark, propellant, gas burst) -> air (78% nitrogen) -> bag (inflate, head hits, vents) -> end (100 ms timeline, blink)
'use strict';

const AB_EYE = ['..77777..', '.7777777.', '77c000c77', '77c000c77', '.7777777.', '..77777..'];
const AB_CHIP = ['.6.6.6.6.6.', '00000000000', '05555555550', '05000000050', '05077777050', '05000000050', '05555555550', '00000000000', '.6.6.6.6.6.'];
const AB_HEAD = ['..4444..', '.444444.', '4ffffff4', 'f0ff0fff', 'ffffffff', 'ff8888ff', '.ffffff.', '..ffff..'];
const AB_KID = ['..444..', '.44444.', '.f0f0f.', '.fffff.', '.0fff0.', '.f000f.', '.ccccc.', 'fcccccf', '.ccccc.', '.5...5.'];

// ---------------------------------------------------------------- props

function abSky(t) { rect(0, 0, LW, LH, 12); for (let i = 0; i < 4; i++) { const x = (i * 90 - pstep(t) * 12) % 330 - 40; rect(x, 40 + i * 22, 36, 8, 7); rect(x + 8, 34 + i * 22, 20, 6, 7); } }
function abRoad(t, speed = 1) {
  rect(0, 300, LW, 120, 5); rect(0, 296, LW, 4, 6);
  for (let i = 0; i < 8; i++) rect(((i * 50 - pstep(t) * 200 * speed) % 400 + 400) % 400 - 50, 352, 26, 4, 10);
}
// side-view car; x = left edge, y = roof top
function abCar(x, y, col = 8, crushed = 0) {
  const w = 110 - crushed;
  rect(x + 22, y, w - 52, 20, col); rect(x + 28, y + 4, (w - 64) / 2, 14, 12); rect(x + 30 + (w - 64) / 2, y + 4, (w - 64) / 2 - 4, 14, 12);
  rect(x, y + 20, w, 24, col); rect(x + w - 6, y + 24, 6, 6, 10); rect(x, y + 26, 4, 6, 8);
  disc(x + 24, y + 46, 9, 0); disc(x + 24, y + 46, 4, 6); disc(x + w - 24, y + 46, 9, 0); disc(x + w - 24, y + 46, 4, 6);
}
function abWall(x, y) { for (let r = 0; r < 10; r++) for (let c = 0; c < 2; c++) { rect(x + c * 14 + (r % 2) * 7 - 7, y + r * 9, 13, 8, 4); } rect(x - 7, y, 2, 90, 2); }
function abBox(x, y, w, h, fill = 0, edge = 7) { rect(x, y, w, h, fill); frame(x, y, w, h, edge, 2); }
function abBar(x, y, w, k, label, col, val) {
  text(label, x, y, 7, 1); if (val) text(val, x + w, y, col, 1, { align: 'right' });
  frame(x, y + 10, w, 12, 7); rect(x + 2, y + 12, Math.max(0, Math.round((w - 4) * clamp(k))), 8, col);
}
function abFlash(t, at) { if (t >= at && t < at + 0.12) rect(0, 0, LW, LH, 7); }
function abBurst(cx, cy, t, at, n = 26, cols = [10, 9, 8, 7]) {
  const lt = t - at; if (lt < 0 || lt > 0.9) return;
  for (let i = 0; i < n; i++) {
    const a = hash(i * 3.1 + at) * TAU, sp = 40 + hash(i * 5.7 + at) * 90, k = pstep(lt);
    const s = Math.max(1, Math.round(4 - k * 4)); rect(cx + Math.cos(a) * sp * k, cy + Math.sin(a) * sp * k, s, s, cols[i % cols.length]);
  }
  if (lt < 0.1) disc(cx, cy, 12, 7);
}
function abSpring(x0, y, x1, col, amp = 6) {     // horizontal zig-zag spring
  const n = 8, step = (x1 - x0) / n;
  for (let i = 0; i < n; i++) line(x0 + i * step, y + (i % 2 ? amp : -amp), x0 + (i + 1) * step, y + (i % 2 ? -amp : amp), col);
}
// sensor close-up: frame, two springs, the proof mass; off = mass offset in px (+ = forward)
function abSensor(x, y, w, off, t, hot) {
  abBox(x, y, w, 90, 1, hot ? 8 : 6);
  const cx = x + w / 2 + off, my = y + 45;
  rect(x + 4, y + 20, 4, 50, 6); rect(x + w - 8, y + 20, 4, 50, 6);
  abSpring(x + 8, my, cx - 18, 7); abSpring(cx + 18, my, x + w - 8, 7);
  rect(cx - 18, my - 18, 36, 36, hot ? 8 : 9); frame(cx - 18, my - 18, 36, 36, 0, 2); text('M', cx, my - 7, 0, 2, { align: 'center' });
  text('FORWARD >', x + w - 6, y + 78, 13, 1, { align: 'right' });
}
function abWheel(cx, cy, r) {
  for (let k = 0; k < 3; k++) { disc(cx, cy, r - k, k === 2 ? 1 : 5); }
  disc(cx, cy, r - 6, 1); rect(cx - r + 6, cy - 2, 2 * r - 12, 5, 5); rect(cx - 2, cy, 5, r - 6, 5); disc(cx, cy, 9, 6); text('SRS', cx, cy - 3, 0, 1, { align: 'center' });
}

// ---------------------------------------------------------------- scenes

PXKIT.scenes.hook = {
  prep(sc) { Object.assign(sc.T, { thirty: cue('thirty'), ms: cue('milliseconds'), save: cue('save your life'), faster: cue('faster than'), blink: cue('blink') }); },
  sfx(sc, S) { const T = sc.T; S('type', T.thirty - 0.1, { dur: T.save - T.thirty + 0.2, gain: -14 }); S('stamp', T.save, { gain: -11 }); S('whoosh', T.faster - 0.2, { gain: -12 }); S('pin', T.blink + 0.1, { gain: -10 }); },
  review: (sc) => [0.9, sc.T.save + 0.3, sc.T.blink + 0.5],
  draw(sc, t) {
    const T = sc.T;
    rect(0, 0, LW, LH, 0); for (let y = 0; y < LH; y += 8) if ((y / 8) % 2) rect(0, y, LW, 4, 1);
    if (t < T.faster - 0.15) {
      abWheel(LW / 2, 250, 70);
      const n = Math.round(lerp(0, 30, clamp((t - T.thirty + 0.1) / (T.save - T.thirty))));
      abBox(40, 40, 190, 92, 0, 10);
      text('TIME LIMIT', LW / 2, 50, 7, 1, { align: 'center' });
      text(String(n).padStart(2, '0'), LW / 2 - 18, 66, n >= 30 ? 8 : 10, 6, { align: "center", shadow: 0 }); text('MS', 196, 90, 7, 2, { align: 'center' });
      if (t >= T.save - 0.05) { rect(30, 352, 210, 30, 8); text('SAVE YOUR LIFE', LW / 2, 360, 7, 2, { align: 'center' }); }
      return;
    }
    text('WHO WINS?', LW / 2, 50, 10, 3, { align: 'center', shadow: 2 });
    const k = ease.out(clamp((t - T.faster + 0.1) / 0.6));
    abBox(20, 110, 230, 150, 1, 7);
    abBar(34, 128, 200, 0.28 * k, 'AIRBAG', 11, '~30 MS');
    abBar(34, 176, 200, 0.95 * k, 'ONE BLINK', 8, '100+ MS');
    sprite(AB_EYE, LW / 2 - 27, 214 + (blink(t, 1) ? 0 : 2), 6);
    if (t >= T.blink + 0.1) { text('AIRBAG WINS!', LW / 2, 296, 11, 2, { align: 'center', shadow: 0 }); }
  },
};

PXKIT.scenes.question = {
  prep(sc) { Object.assign(sc.T, { know: cue('does it know'), crashed: cue('crashed') }); },
  sfx(sc, S) { S('zip', sc.T.at, { gain: -13 }); S('pin', sc.T.crashed, { gain: -11 }); },
  review: (sc) => [sc.T.crashed + 0.3],
  draw(sc, t) {
    const T = sc.T;
    abSky(t); abRoad(t, 1.4);
    abCar(80, 250 + (blink(t, 6) ? 0 : 1));
    text('HOW DOES IT', LW / 2, 130, 7, 3, { align: 'center', shadow: 1 });
    text('KNOW?', LW / 2, 162, 10, 4, { align: 'center', shadow: 1 });
    if (t >= T.crashed && blink(t, 3)) text('?', 135, 214, 8, 3, { align: 'center', shadow: 0 });
  },
};

PXKIT.scenes.chip = {
  prep(sc) { Object.assign(sc.T, { tiny: cue('tiny chip'), inside: cue('Inside it'), weight: cue('microscopic weight'), springs: cue('springs') }); },
  sfx(sc, S) { const T = sc.T; S('whoosh', sc.T.at, { gain: -12 }); S('pin', T.tiny + 0.2, { gain: -10 }); S('zip', T.inside, { gain: -12 }); S('pin', T.weight + 0.3, { gain: -12 }); S('type', T.springs, { dur: 0.8, gain: -16 }); },
  review: (sc) => [sc.T.tiny + 0.5, sc.T.weight + 0.5, sc.T.springs + 0.6],
  draw(sc, t) {
    const T = sc.T;
    rect(0, 0, LW, LH, 1);
    if (t < T.inside - 0.1) {
      abCar(80, 200, 8); frame(70, 180, 130, 90, blink(t, 3) ? 10 : 9, 2);
      text('HIDDEN', LW / 2, 60, 7, 3, { align: 'center', shadow: 0 });
      if (t >= T.tiny - 0.1) {
        sprite(AB_CHIP, 103, 300, 6); text('CRASH SENSOR', LW / 2, 368, 10, 2, { align: 'center' });
        line(LW / 2, 296, LW / 2, 266, 10);
      }
      return;
    }
    text('INSIDE THE CHIP', LW / 2, 50, 10, 2, { align: 'center', shadow: 0 });
    const wob = t >= T.springs ? Math.round(Math.sin(pstep(t) * 14) * 3 * Math.max(0, 1 - (t - T.springs))) : 0;
    abSensor(20, 120, 230, wob, t, false);
    if (t >= T.weight - 0.1) { text('TINY WEIGHT', 135, 226, 9, 1, { align: 'center' }); line(135, 222, 135, 186, 9); }
    if (t >= T.springs - 0.1) { text('SPRINGS', 60, 236, 7, 1, { align: 'center' }); text('SPRINGS', 212, 236, 7, 1, { align: 'center' }); }
  },
};

PXKIT.scenes.test = {
  prep(sc) { Object.assign(sc.T, { brake: cue('Brake hard'), barely: cue('barely moves'), crash: cue('in a crash'), slams: cue('slams forward'), fires: cue('fires the airbag') }); },
  sfx(sc, S) {
    const T = sc.T;
    S('whooshDown', T.brake, { gain: -12 }); S('pin', T.barely + 0.2, { gain: -13 });
    S('riser', T.crash - 0.3, { dur: T.slams - T.crash + 0.3, gain: -14 }); S('boom', T.slams, { gain: -8 }); S('stamp', T.slams + 0.15, { gain: -10 }); S('zip', T.fires, { gain: -9 });
  },
  review: (sc) => [sc.T.barely + 0.3, sc.T.slams + 0.4, sc.T.fires + 0.5],
  draw(sc, t) {
    const T = sc.T, crash = t >= T.crash - 0.1, hit = t >= T.slams;
    rect(0, 0, LW, LH, 0);
    // top: the road
    rect(0, 0, LW, 150, 12); rect(0, 120, LW, 30, 5);
    let cx = 70, off = 0;
    if (!crash) {
      const k = clamp((t - T.brake) / 1.0); cx = 30 + 50 * ease.out(k);
      if (t >= T.brake) for (let i = 0; i < 3; i++) rect(cx - 10 - i * 14, 112, 10, 2, 0);
      off = Math.round(6 * Math.sin(clamp((t - T.brake) / 1.2) * Math.PI));
      text('BRAKE HARD', LW / 2, 16, 7, 2, { align: 'center', shadow: 1 });
    } else {
      abWall(236, 30);
      const k = clamp((t - T.crash + 0.1) / (T.slams - T.crash + 0.1)); cx = lerp(20, 120, ease.in(k));
      off = hit ? 72 : Math.round(6 * k);
      text('CRASH!', 90, 16, 8, 2, { align: 'center', shadow: 0 });
    }
    abCar(cx, 66, 8, hit ? 16 : 0);
    if (hit) abBurst(232, 96, t, T.slams);
    // bottom: sensor + meter
    abSensor(20, 172, 230, Math.min(off, 72), t, hit);
    abBox(20, 280, 230, 100, 1, 7);
    const g = hit ? 1 : crash ? 0.3 : 0.25 * Math.sin(clamp((t - T.brake) / 1.2) * Math.PI);
    abBar(34, 292, 200, g, 'JOLT', hit ? 8 : 11);
    rect(34 + 150, 300, 2, 16, 10); text('LIMIT', 185, 320, 10, 1, { align: 'center' });
    if (!crash && t >= T.barely - 0.1) text('SAFE: NO FIRE', LW / 2, 344, 11, 2, { align: 'center' });
    if (t >= T.fires - 0.05) { if (blink(t, 4)) text('FIRE AIRBAG!', LW / 2, 344, 8, 2, { align: 'center' }); }
    abFlash(t, T.slams);
  },
};

PXKIT.scenes.charge = {
  prep(sc) { Object.assign(sc.T, { spark: cue('spark'), charge: cue('chemical charge'), burns: cue('burns'), huge: cue('huge burst'), gas: cue('of gas') }); },
  sfx(sc, S) { const T = sc.T; S('zip', T.spark, { gain: -10 }); S('pin', T.charge, { gain: -12 }); S('riser', T.burns - 0.1, { dur: T.huge - T.burns + 0.1, gain: -13 }); S('boom', T.huge + 0.1, { gain: -7 }); S('whoosh', T.gas, { gain: -10 }); },
  review: (sc) => [sc.T.spark + 0.3, sc.T.burns + 0.5, sc.T.gas + 0.3],
  draw(sc, t) {
    const T = sc.T;
    rect(0, 0, LW, LH, 0);
    text('INFLATOR', LW / 2, 30, 6, 2, { align: 'center' });
    // canister cross-section
    abBox(60, 150, 150, 120, 5, 6);
    const lit = t >= T.burns, out = t >= T.huge;
    for (let i = 0; i < 24; i++) {
      const x = 74 + (i % 6) * 22, y = 166 + Math.floor(i / 6) * 24;
      const hot = lit && hash(i * 4.1) < clamp((t - T.burns) / 0.6);
      if (!out) rect(x, y + (hot ? Math.round(Math.sin(t * 40 + i) * 1) : 0), 14, 14, hot ? (blink(t + i * 0.1, 6) ? 8 : 9) : 9);
    }
    if (t >= T.spark - 0.05 && t < T.burns + 0.3) { const s = blink(t, 8) ? 10 : 7; rect(130, 132, 10, 18, 6); disc(135, 128, 6, s); for (let k = 0; k < 6; k++) px(135 + Math.cos(k + t * 30) * 10, 128 + Math.sin(k + t * 30) * 10, 10); }
    if (t >= T.spark - 0.05) text('SPARK', 180, 120, 10, 1);
    if (t >= T.charge - 0.1 && !out) text('CHEMICAL CHARGE', LW / 2, 290, 9, 1, { align: 'center' });
    if (out) {
      const lt = t - T.huge;
      for (let i = 0; i < 70; i++) {
        const a = hash(i * 2.3) * TAU, r = 20 + ((pstep(lt) * (120 + hash(i) * 120) + hash(i * 7) * 30) % 220);
        rect(135 + Math.cos(a) * r, 210 + Math.sin(a) * r * 0.9, 4, 4, i % 4 ? 7 : 6);
      }
      rainbow('BOOM!', LW / 2, 70, 5, t);
      if (t >= T.gas - 0.1) { abBox(70, 300, 130, 36, 0, 7); text('GAS!', LW / 2, 308, 7, 3, { align: 'center' }); }
      abFlash(t, T.huge + 0.1);
    }
  },
};

PXKIT.scenes.air = {
  prep(sc) { Object.assign(sc.T, { nitrogen: cue('nitrogen'), same: cue('the same stuff'), breathing: cue('breathing') }); },
  sfx(sc, S) { const T = sc.T; S('pin', T.nitrogen, { gain: -10 }); S('type', T.same, { dur: 1.0, gain: -15 }); S('pin', T.breathing + 0.3, { gain: -11 }); },
  review: (sc) => [sc.T.nitrogen + 0.4, sc.T.breathing + 0.6],
  draw(sc, t) {
    const T = sc.T;
    rect(0, 0, LW, LH, 1);
    text('MOSTLY', LW / 2, 36, 7, 2, { align: 'center' });
    text('NITROGEN', LW / 2, 56, 12, 4, { align: 'center', shadow: 0 });
    for (let i = 0; i < 18; i++) { const x = 30 + hash(i * 3) * 210, y = 110 + ((hash(i * 5) * 120 + pstep(t) * 14) % 120); rect(x, y, 6, 6, 12); rect(x + 6, y, 6, 6, 12); }
    if (t >= T.same - 0.1) {
      sprite(AB_KID, LW / 2 - 21, 236, 6);
      for (let i = 0; i < 4; i++) { const ph = (pstep(t) * 0.8 + i / 4) % 1; rect(LW / 2 + 22 + ph * 30, 262 - ph * 20, 3, 3, 12); }
      abBox(20, 310, 230, 72, 0, 7);
      text('AIR YOU BREATHE', LW / 2, 318, 7, 1, { align: 'center' });
      const k = ease.out(clamp((t - T.same) / 0.8));
      rect(30, 332, Math.round(163 * k), 16, 12); rect(30 + 163, 332, Math.round(44 * k), 16, 11); rect(30 + 207, 332, Math.round(3 * k), 16, 6);
      if (k > 0.9) { text('78% NITROGEN', 30, 356, 12, 1); text('21% O2', 240, 356, 11, 1, { align: 'right' }); }
    }
  },
};

PXKIT.scenes.bag = {
  prep(sc) { Object.assign(sc.T, { bursts: cue('bag bursts'), head: cue('head hits'), letting: cue('letting gas'), holes: cue('tiny holes'), bounce: cue('bounce back') }); },
  sfx(sc, S) {
    const T = sc.T;
    S('boom', T.bursts + 0.1, { gain: -9 }); S('whoosh', T.bursts + 0.2, { gain: -10 }); S('stamp', T.head + 0.1, { gain: -12 });
    S('whooshDown', T.letting, { gain: -12 }); S('pin', T.holes + 0.2, { gain: -12 }); S('pin', T.bounce + 0.2, { gain: -10 });
  },
  review: (sc) => [sc.T.bursts + 0.5, sc.T.head + 0.3, sc.T.holes + 0.4, sc.T.bounce + 0.4],
  draw(sc, t) {
    const T = sc.T;
    rect(0, 0, LW, LH, 13); rect(0, 330, LW, 90, 5);
    // dashboard + wheel column on the right, driver on the left
    rect(200, 150, 70, 180, 0); line(200, 260, 170, 200, 6); line(201, 260, 171, 200, 6);
    rect(160, 160, 8, 90, 5);                                                  // wheel rim (side view)
    const infl = clamp((t - T.bursts - 0.1) / 0.25), defl = clamp((t - T.letting) / 2.2);
    const r = Math.round(infl * (52 - 16 * defl));
    if (r > 0) { disc(160 - r * 0.5, 205, r, 7); disc(160 - r * 0.5, 205, Math.max(0, r - 4), 6); disc(160 - r * 0.5 - 6, 200, Math.max(0, r - 14), 7); }
    // driver
    const fwd = t < T.head - 0.3 ? 0 : clamp((t - T.head + 0.3) / 0.35);
    const hx = lerp(0, 160 - r * 1.5 - 40, ease.out(fwd));
    rect(0, 236, 40, 90, 4); rect(hx + 8, 232, 30, 60, 12); sprite(AB_HEAD, hx, 176, 6);
    // vent puffs
    if (t >= T.letting) for (let i = 0; i < 10; i++) { const ph = (pstep(t) * 1.4 + i / 10) % 1; disc(160 + ph * 40, 250 + Math.sin(i) * 20 + ph * 30, 1 + Math.floor(ph * 4), ph < 0.5 ? 7 : 6); }
    if (t >= T.bursts + 0.1 && t < T.head) text('INFLATE!', LW / 2, 60, 10, 3, { align: 'center', shadow: 0 });
    if (t >= T.letting - 0.1) { abBox(20, 40, 230, 60, 0, 7); text('VENT HOLES', LW / 2, 50, 7, 2, { align: 'center' }); text('LET GAS OUT', LW / 2, 72, 6, 2, { align: 'center' }); }
    if (t >= T.bounce) { rect(30, 350, 210, 34, 11); text('NO BOUNCE', LW / 2, 358, 0, 3, { align: 'center' }); }
    abFlash(t, T.bursts + 0.1);
  },
};

PXKIT.scenes.end = {
  prep(sc) { Object.assign(sc.T, { tenth: cue('tenth'), second: cue('second'), blinkE: cue('Blink and'), miss: cue('miss it') }); },
  sfx(sc, S) { const T = sc.T; S('type', sc.T.at, { dur: T.second - sc.T.at + 0.3, gain: -15 }); S('pin', T.second + 0.2, { gain: -10 }); S('whooshDown', T.blinkE, { gain: -11 }); S('stamp', T.miss, { gain: -9 }); },
  review: (sc) => [sc.T.second + 0.4, sc.T.blinkE + 0.15, sc.T.miss + 0.3, DURATION - 0.3],
  draw(sc, t) {
    const T = sc.T;
    rect(0, 0, LW, LH, 0); for (let i = 0; i < 40; i++) px(hash(i * 3) * LW, hash(i * 7) * 400, 5);
    text('WHOLE CRASH', LW / 2, 50, 7, 2, { align: 'center' });
    const k = clamp((t - sc.T.at) / (T.second + 0.2 - sc.T.at)), ms = Math.round(100 * k);
    text(String(ms).padStart(3, '0') + ' MS', LW / 2, 80, 10, 5, { align: 'center', shadow: 2 });
    const x0 = 30, w = 210;
    frame(x0, 160, w, 18, 7); rect(x0 + 2, 162, Math.round((w - 4) * k), 14, k < 1 ? 9 : 11);
    [[0, 'CRASH'], [30, 'BAG FULL'], [100, 'DONE']].forEach(([m, lab], i) => {
      const x = x0 + (w * m) / 100; rect(x - 1, 180, 2, 8, 7);
      if (k * 100 >= m) text(lab, clamp(x, 30, 240), 194 + (i % 2) * 14, 7, 1, { align: i === 0 ? 'left' : i === 2 ? 'right' : 'center' });
    });
    if (t >= T.second) { abBox(40, 240, 190, 44, 1, 10); text('= 1/10 SECOND', LW / 2, 256, 10, 2, { align: 'center' }); }
    // the blink: lids close then reopen on the punchline
    if (t >= T.blinkE - 0.05) {
      const c = t < T.miss ? clamp((t - T.blinkE + 0.05) / 0.2) : clamp(1 - (t - T.miss - 0.35) / 0.25);
      const h = Math.round((LH / 2) * c); rect(0, 0, LW, h, 0); rect(0, LH - h, LW, h, 0);
      if (c > 0.95) { rect(0, 0, LW, LH, 0); if (blink(t, 4)) text('...', LW / 2, 200, 7, 4, { align: 'center' }); }
      if (t >= T.miss + 0.35) { abBox(30, 300, 210, 50, 0, 8); rainbow('MISSED IT!', LW / 2, 316, 3, t); }
    }
  },
};
