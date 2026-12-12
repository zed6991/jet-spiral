// "Why You Procrastinate" (shorts/procrastinate): told on a phone at 11 p.m.
// lock (essay due, 47 pickups) -> chat with your Brain -> relief cuts (scroll / snack / clean room) -> mood repair card
// -> pressure notifications, swiped away -> doc (one ugly sentence) -> notes (forgive yourself + study) -> guilt/kindness
// toggles -> app switcher: swipe this video away, open the doc.
'use strict';

SCKIT.clock = (t) => (t < 41 ? '11:00' : '11:01');
let SHAKE = [];
SCKIT.shake = (t) => SHAKE.reduce((m, [a, b]) => (t >= a && t < b ? 9 * (1 - (t - a) / (b - a)) : m), 0);

function wallpaper(c, t) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1a1446'); g.addColorStop(0.55, '#3a1a5c'); g.addColorStop(1, '#0d0a1f');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  [[260, 1300, 420, 'rgba(255,90,140,0.25)'], [820, 700, 380, 'rgba(90,140,255,0.22)'], [540, 1700, 500, 'rgba(160,90,255,0.2)']].forEach(([x, y, r, col]) => {
    const rg = c.createRadialGradient(x + Math.sin(t * 0.3) * 30, y, 0, x, y, r); rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = rg; c.fillRect(0, 0, W, H);
  });
}

SCKIT.scenes.lock = {
  noStatus: false,
  prep(sc) { Object.assign(sc.T, { due: cue("essay's due"), picked: cue('picked up'), n47: cue('forty-seven') }); SHAKE.push([sc.T.due, sc.T.due + 0.35]); },
  sfx(sc, S) { const T = sc.T; S('buzz', T.due - 0.1, { gain: -12 }); S('pin', T.due, { gain: -12 }); for (let i = 0; i < 6; i++) S('slap', T.picked + i * 0.22, { gain: -18 }); S('pin', T.n47 + 0.2, { gain: -11 }); },
  review: (sc) => [0.8, sc.T.due + 0.6, sc.T.n47 + 0.5],
  cam: (sc, t) => ({ x: W / 2, y: H / 2, s: 1 + 0.06 * ease.inOut(clamp((t - sc.T.picked) / 1.2)) }),
  draw(c, sc, t) {
    const T = sc.T;
    wallpaper(c, t);
    // repeated wake/sleep while picking up the phone
    const flick = t > T.picked && t < T.n47 + 0.4 ? (Math.floor((t - T.picked) * 9) % 2 ? 0.55 : 0) : 0;
    txt(c, 'Tuesday, October 13', W / 2, 300, 44, 'rgba(255,255,255,0.85)', 600, 'center');
    txt(c, '11:00', W / 2, 520, 250, '#fff', 600, 'center');
    notif(c, t, T.due - 0.05, 660, '13', UI.red, 'Calendar', 'Essay due', 'Tomorrow, 9:00 AM');
    if (t >= T.picked) {
      const n = Math.min(47, Math.max(1, Math.round(47 * clamp((t - T.picked) / (T.n47 + 0.45 - T.picked)))));
      const k = spring(t, T.picked, 0.4);
      c.save(); c.globalAlpha *= k; rr(c, 140, 900, 800, 300, 50, 'rgba(30,30,36,0.85)');
      txt(c, 'SCREEN TIME', 200, 975, 30, UI.dim, 700); txt(c, String(n), 200, 1120, 140, n >= 47 ? UI.yellow : '#fff', 800);
      txt(c, 'pickups today', 200 + c.measureText(String(n)).width + 30, 1110, 46, '#fff', 500);
      c.restore();
      for (let i = 0; i < 6; i++) tap(c, t, T.picked + i * 0.22, 540 + (i % 2 ? 60 : -40), 1650);
    }
    if (flick) { c.fillStyle = `rgba(0,0,0,${flick})`; c.fillRect(0, 0, W, H); }
  },
};

SCKIT.scenes.chat = {
  prep(sc) { Object.assign(sc.T, { lazy: cue('lazy'), not: cue("You're not"), psych: cue('Psychologists'), task: cue('The task'), bored: cue('bored'), anxious: cue('anxious'), enough: cue('not good enough'), relief: cue('relief') }); },
  sfx(sc, S) { const T = sc.T; S('whoosh', sc.T.at, { gain: -16 }); [T.lazy - 0.1, T.not + 0.1, T.psych + 0.2, T.task, T.bored, T.anxious, T.enough, T.relief - 0.3].forEach((x, i) => S(i === 0 ? 'zip' : 'pin', x, { gain: i === 0 ? -14 : -16 })); },
  review: (sc) => [sc.T.not + 0.5, sc.T.psych + 1.4, sc.T.enough + 0.6, sc.T.relief + 0.6],
  draw(c, sc, t) {
    const T = sc.T;
    c.fillStyle = UI.bg; c.fillRect(0, 0, W, H);
    // header: contact
    rr(c, 0, 0, W, 330, 0, '#121214'); rr(c, 0, 329, W, 2, 0, UI.line);
    txt(c, '‹', 50, 225, 90, UI.blue, 300);
    c.beginPath(); c.arc(W / 2, 205, 62, 0, TAU); c.fillStyle = '#ff7aa8'; c.fill(); txt(c, '🧠', W / 2, 208, 66, '#fff', 400, 'center', 'middle');
    txt(c, 'Brain', W / 2, 305, 34, '#fff', 600, 'center');
    const msgs = [
      [T.lazy - 0.15, 'right', 'why am i so lazy 😩'],
      [T.not, 'left', "you're not lazy"],
      [T.psych + 0.15, 'left', "it's mostly about feelings, not time"],
      [T.task, 'left', 'that essay makes you feel…'],
      [T.bored, 'left', '😴 bored'], [T.anxious, 'left', '😰 anxious'], [T.enough, 'left', '😞 not good enough'],
      [T.relief - 0.35, 'left', 'so i got you some relief 🍪📱'],
    ];
    // lay out from the top; scroll so the newest bubble stays above the input bar
    let y = 380; const tops = [];
    c.save();
    for (const [at, side, s] of msgs) { tops.push(y); if (t >= at - 0.4) y += bubble(c, -1, at, s, side, -9999); }
    const bottom = y, scroll = Math.max(0, bottom - 1420);
    c.restore();
    c.save(); c.beginPath(); c.rect(0, 332, W, 1180); c.clip();
    c.translate(0, -scroll); let yy = 380;
    msgs.forEach(([at, side, s], i) => {
      if (t < at - 0.4) return;
      if (side === 'left' && t < at && t >= at - 0.4) { typing(c, t, 50, yy); return; }
      yy += bubble(c, t, at, s, side, yy);
      if (i === 2 && t >= at + 0.6) { txt(c, 'Sirois & Pychyl, 2013', 80, yy + 8, 28, UI.dim, 400); yy += 40; }
    });
    c.restore();
    rr(c, 0, 1500, W, 420, 0, '#121214');
    rr(c, 60, 1540, W - 200, 90, 45, '#1c1c1e'); txt(c, 'iMessage', 100, 1598, 38, '#5a5a5e');
    c.beginPath(); c.arc(W - 90, 1585, 42, 0, TAU); c.fillStyle = UI.blue; c.fill(); txt(c, '↑', W - 90, 1588, 50, '#fff', 700, 'center', 'middle');
    if (t >= T.lazy - 0.4 && t < T.lazy) tap(c, t, T.lazy - 0.4, W - 90, 1585);
  },
};

SCKIT.scenes.relief = {
  prep(sc) { Object.assign(sc.T, { scroll: cue('Scroll'), snack: cue('Snack'), clean: cue('Clean your room') }); },
  sfx(sc, S) { const T = sc.T; S('whoosh', T.scroll, { gain: -11 }); S('slap', T.snack + 0.2, { gain: -14 }); S('pin', T.clean + 0.2, { gain: -14 }); S('pin', T.clean + 0.4, { gain: -14 }); S('pin', T.clean + 0.6, { gain: -14 }); },
  review: (sc) => [sc.T.scroll + 0.3, sc.T.snack + 0.3, sc.T.clean + 0.5],
  draw(c, sc, t) {
    const T = sc.T;
    if (t < T.snack) {             // endless feed
      const cols = [['#ff5f6d', '#ffc371'], ['#36d1dc', '#5b86e5'], ['#cc2b5e', '#753a88'], ['#11998e', '#38ef7d'], ['#fc4a1a', '#f7b733']];
      const off = Math.max(0, t - T.scroll) * 5200;
      for (let i = 0; i < 6; i++) {
        const y = i * H - (off % H) - Math.floor(off / H) * 0, idx = (i + Math.floor(off / H)) % cols.length;
        const g = c.createLinearGradient(0, y, W, y + H); g.addColorStop(0, cols[idx][0]); g.addColorStop(1, cols[idx][1]); c.fillStyle = g; c.fillRect(0, y, W, H);
        txt(c, ['😂', '🐶', '💅', '🔥', '🤯'][idx], W / 2, y + H / 2, 260, '#fff', 400, 'center', 'middle');
        ['♥', '💬', '↗'].forEach((ic, j) => txt(c, ic, W - 90, y + 1100 + j * 150, 72, '#fff', 700, 'center'));
      }
      txt(c, 'For You', W / 2, 190, 42, '#fff', 700, 'center');
    } else if (t < T.clean) {      // snack delivery
      c.fillStyle = '#101012'; c.fillRect(0, 0, W, H);
      txt(c, 'Late night cravings', 70, 300, 64, '#fff', 800);
      rr(c, 70, 380, W - 140, 760, 50, '#1f1f22');
      txt(c, '🍪', W / 2, 700, 300, '#fff', 400, 'center', 'middle');
      txt(c, 'Cookie box (12)', 120, 960, 52, '#fff', 700); txt(c, '20 min · free delivery', 120, 1030, 40, UI.dim);
      const k = spring(t, T.snack + 0.2, 0.35); rr(c, 70, 1200, W - 140, 150, 75, k > 0.5 ? UI.green : '#ff6b35');
      txt(c, k > 0.5 ? 'Ordered ✓' : 'Order again', W / 2, 1290, 52, '#fff', 800, 'center');
      tap(c, t, T.snack + 0.15, W / 2, 1275);
    } else {                       // reminders: everything except the essay
      c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
      txt(c, 'Today', 70, 300, 80, '#fff', 800);
      [['clean room', 0.2], ['alphabetize books', 0.4], ['reorganize desk', 0.6], ['ESSAY', 99]].forEach(([s, d], i) => {
        const y = 440 + i * 160, done = t >= T.clean + d;
        c.beginPath(); c.arc(120, y, 34, 0, TAU); c.lineWidth = 5; c.strokeStyle = s === 'ESSAY' ? UI.red : UI.orange; c.stroke();
        if (done) { c.fillStyle = UI.orange; c.fill(); txt(c, '✓', 120, y + 2, 46, '#000', 800, 'center', 'middle'); }
        txt(c, s, 190, y + 16, 50, s === 'ESSAY' ? UI.red : done ? UI.dim : '#fff', s === 'ESSAY' ? 800 : 500);
        rr(c, 190, y + 70, W - 260, 2, 0, UI.line);
      });
    }
  },
};

SCKIT.scenes.repair = {
  prep(sc) { Object.assign(sc.T, { mood: cue('mood repair'), flaw: cue('character flaw') }); },
  sfx(sc, S) { const T = sc.T; S('pin', T.mood, { gain: -12 }); S('stamp', T.flaw + 0.1, { gain: -13 }); },
  review: (sc) => [sc.T.flaw + 0.5],
  draw(c, sc, t) {
    const T = sc.T;
    wallpaper(c, t); c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillRect(0, 0, W, H);
    const k = spring(t, T.mood - 0.1, 0.45);
    c.save(); c.globalAlpha *= clamp(k * 2); c.translate(W / 2, 900); c.scale(lerp(0.8, 1, k), lerp(0.8, 1, k)); c.translate(-W / 2, -900);
    rr(c, 90, 520, W - 180, 760, 60, 'rgba(40,40,46,0.92)');
    txt(c, 'DIAGNOSIS', W / 2, 620, 32, UI.dim, 700, 'center');
    txt(c, '🩹', W / 2, 770, 130, '#fff', 400, 'center', 'middle');
    txt(c, '✅  mood repair', 170, 970, 60, '#fff', 800);
    const f = fadeIn(t, T.flaw - 0.1);
    c.globalAlpha *= 1; txt(c, '❌  character flaw', 170, 1110, 56, `rgba(255,255,255,${0.4 + 0.3 * f})`, 500);
    const sk = clamp((t - T.flaw - 0.05) / 0.3); if (sk > 0) { rr(c, 250, 1092, (W - 400) * sk, 6, 3, UI.red); }
    c.restore();
  },
};

SCKIT.scenes.pressure = {
  prep(sc) { Object.assign(sc.T, { more: cue('more pressure'), two: cue('two things') }); SHAKE.push([sc.T.at + 0.3, sc.T.at + 1.4]); },
  sfx(sc, S) { const T = sc.T; for (let i = 0; i < 4; i++) S('buzz', sc.T.at + 0.15 + i * 0.3, { gain: -14 }); S('whoosh', T.two - 0.15, { gain: -10 }); S('pin', T.two + 0.25, { gain: -11 }); },
  review: (sc) => [sc.T.more + 0.3, sc.T.two + 0.6],
  draw(c, sc, t) {
    const T = sc.T, at = sc.T.at;
    wallpaper(c, t);
    const items = [['⚠️', UI.orange, 'Reminder', 'DO IT NOW!!', null], ['😤', UI.red, 'You', "you're SO behind", null], ['⏰', UI.purple, 'Clock', '9 hours left', null], ['🙄', UI.pink, 'Inner critic', 'why are you like this', null]];
    let y = 300;
    items.forEach((it, i) => { y += notif(c, t, at + 0.15 + i * 0.3, y, it[0], it[1], it[2], it[3], it[4], { out: T.two - 0.2 + i * 0.04 }); });
    if (t > T.two - 0.25 && t < T.two + 0.2) tap(c, t, T.two - 0.25, 540, 1200);
    if (t >= T.two) {
      const k = spring(t, T.two + 0.05, 0.45);
      c.save(); c.globalAlpha *= clamp(k * 2); c.translate(0, (1 - k) * 80);
      rr(c, 90, 640, W - 180, 560, 60, 'rgba(40,40,46,0.94)');
      txt(c, 'THE FIX', W / 2, 740, 32, UI.dim, 700, 'center');
      txt(c, '1  shrink the feeling', 160, 900, 58, '#fff', 800);
      txt(c, '2  forgive yourself', 160, 1060, 58, '#fff', 800);
      c.restore();
    }
  },
};

SCKIT.scenes.doc = {
  prep(sc) { Object.assign(sc.T, { shrink: cue('shrink'), open: cue('open the document'), write: cue('write one ugly'), ugly: cue('ugly sentence') }); },
  sfx(sc, S) { const T = sc.T; S('slap', T.open + 0.1, { gain: -14 }); S('type', T.write, { dur: 1.4, gain: -14 }); S('pin', T.ugly + 0.6, { gain: -11 }); },
  review: (sc) => [sc.T.shrink + 0.5, sc.T.open + 0.6, sc.T.ugly + 0.6],
  cam: (sc, t) => { const k = ease.inOut(clamp((t - sc.T.write) / 0.7)); return { x: lerp(W / 2, 505, k), y: lerp(H / 2, 820, k), s: lerp(1, 1.15, k) }; },
  draw(c, sc, t) {
    const T = sc.T;
    c.fillStyle = '#f2f2f7'; c.fillRect(0, 0, W, H);
    rr(c, 0, 0, W, 300, 0, '#ffffff'); rr(c, 0, 299, W, 2, 0, '#d1d1d6');
    txt(c, 'Essay (final) (actually final)', 70, 250, 44, '#000', 700);
    rr(c, 60, 360, W - 120, 1300, 16, '#ffffff');
    const s = 'Okay so this essay is about… stuff.';
    const k = clamp((t - T.write) / 1.3), shown = s.slice(0, Math.round(s.length * k));
    txt(c, shown, 120, 520, 46, '#1c1c1e', 400);
    c.font = F(46); cursor(c, t, 124 + c.measureText(shown).width, 520, 46);
    if (t >= T.ugly + 0.5) {
      const kk = spring(t, T.ugly + 0.5, 0.4); c.save(); c.globalAlpha *= clamp(kk * 2);
      rr(c, 560, 580, 400, 120, 24, '#fff4c2'); txt(c, 'ugly ✓  but started', 590, 655, 38, '#8a6d00', 700); c.restore();
      txt(c, `${shown.split(' ').length} words`, W - 120, 1610, 32, '#8e8e93', 500, 'right');
    }
    if (t < T.open + 0.3) { c.fillStyle = `rgba(0,0,0,${0.6 * (1 - clamp((t - T.open) / 0.3))})`; c.fillRect(0, 0, W, H); txt(c, 'Essay', W / 2, H / 2, 70, `rgba(255,255,255,${1 - clamp((t - T.open) / 0.3)})`, 700, 'center'); }
  },
  darkStatus: true,
};

SCKIT.scenes.forgive = {
  prep(sc) { Object.assign(sc.T, { forgive: cue('forgive yourself'), last: cue('last time'), study: cue('In one study'), less: cue('procrastinated less'), next: cue('next one') }); },
  sfx(sc, S) { const T = sc.T; S('type', T.forgive, { dur: 1.2, gain: -15 }); S('whoosh', T.study, { gain: -14 }); S('pin', T.less, { gain: -11 }); },
  review: (sc) => [sc.T.last + 0.5, sc.T.less + 0.5, sc.T.next + 0.4],
  draw(c, sc, t) {
    const T = sc.T;
    c.fillStyle = '#1c1c1e'; c.fillRect(0, 0, W, H);
    rr(c, 0, 0, W, 300, 0, '#1c1c1e'); txt(c, '‹ Notes', 50, 230, 44, UI.yellow, 500);
    txt(c, 'Note to self', 70, 420, 72, '#fff', 800);
    const s = 'I forgive myself for last time.', k = clamp((t - T.forgive) / 1.0), shown = s.slice(0, Math.round(s.length * k));
    txt(c, shown, 70, 540, 52, '#fff', 400); c.font = F(52); if (k < 1) cursor(c, t, 74 + c.measureText(shown).width, 540, 52);
    if (t >= T.study - 0.1) {
      const kk = spring(t, T.study - 0.1, 0.5); c.save(); c.globalAlpha *= clamp(kk * 2); c.translate(0, (1 - kk) * 200);
      rr(c, 60, 700, W - 120, 800, 50, '#2c2c2e');
      txt(c, '🎓  ONE STUDY', 120, 800, 36, UI.teal, 800);
      wrap(c, 'Students who forgave themselves for procrastinating on their first exam', W - 240, 48, 600).forEach((l, i) => txt(c, l, 120, 900 + i * 64, 48, '#fff', 600));
      if (t >= T.less - 0.15) {
        txt(c, '↓', 120, 1170, 70, UI.green, 800);
        wrap(c, 'procrastinated less before the next one', W - 300, 52, 800).forEach((l, i) => txt(c, l, 200, 1160 + i * 66, 52, UI.green, 800));
      }
      txt(c, 'Wohl, Pychyl & Bennett, 2010', 120, 1440, 30, UI.dim);
      c.restore();
    }
  },
};

SCKIT.scenes.toggles = {
  prep(sc) { Object.assign(sc.T, { guilt: cue('Guilt'), stuck: cue('stuck'), kind: cue('Kindness'), moving: cue('moving') }); },
  sfx(sc, S) { const T = sc.T; S('slap', T.stuck - 0.1, { gain: -12 }); S('slap', T.kind + 0.2, { gain: -12 }); S('pin', T.moving, { gain: -12 }); },
  review: (sc) => [sc.T.stuck + 0.3, sc.T.moving + 0.3],
  draw(c, sc, t) {
    const T = sc.T;
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    txt(c, 'Settings', 70, 300, 80, '#fff', 800);
    rr(c, 50, 420, W - 100, 420, 40, UI.panel);
    const g = 1 - ease.inOut(clamp((t - T.stuck + 0.1) / 0.25)), kd = ease.inOut(clamp((t - T.kind - 0.2) / 0.25));
    txt(c, '😣', 110, 545, 60, '#fff', 400, 'left', 'middle'); txt(c, 'Guilt', 210, 565, 52, '#fff', 600); toggle(c, W - 230, 505, g, UI.red);
    rr(c, 110, 628, W - 220, 2, 0, UI.line);
    txt(c, '🤍', 110, 735, 60, '#fff', 400, 'left', 'middle'); txt(c, 'Kindness', 210, 755, 52, '#fff', 600); toggle(c, W - 230, 695, kd, UI.green);
    txt(c, g < 0.5 ? 'Guilt keeps you stuck. Turned off.' : 'Guilt keeps you stuck.', 70, 920, 36, UI.dim);
    if (kd > 0.5) txt(c, 'Kindness gets you moving.', 70, 980, 36, UI.green, 600);
    tap(c, t, T.stuck - 0.1, W - 165, 545); tap(c, t, T.kind + 0.2, W - 165, 735);
  },
};

SCKIT.scenes.close = {
  prep(sc) { Object.assign(sc.T, { close: cue('close'), write: cue('write that'), sentence: cue('sentence#2') }); },
  sfx(sc, S) { const T = sc.T; S('whoosh', T.close, { gain: -10 }); S('slap', T.write - 0.05, { gain: -13 }); S('type', T.write + 0.4, { dur: 1.0, gain: -15 }); },
  review: (sc) => [sc.T.close + 0.4, sc.T.write + 0.6, DURATION - 0.3],
  draw(c, sc, t) {
    const T = sc.T;
    if (t < T.write) {   // app switcher: swipe this video away
      wallpaper(c, t); c.fillStyle = 'rgba(0,0,0,0.4)'; c.fillRect(0, 0, W, H);
      const up = ease.in(clamp((t - T.close) / 0.45));
      const card = (x, y, title, fill, icon) => { rr(c, x, y, 520, 1000, 50, fill); txt(c, title, x + 20, y - 30, 38, '#fff', 600); txt(c, icon, x + 260, y + 500, 180, '#fff', 400, 'center', 'middle'); };
      card(560, 520, 'Docs', '#f2f2f7', '📝');
      c.save(); c.translate(0, -up * 1500); card(-40, 460, 'this video', '#111', '▶'); c.restore();
      if (t >= T.close - 0.1 && t < T.close + 0.4) { const k = clamp((t - T.close + 0.1) / 0.5); c.beginPath(); c.arc(220, lerp(1300, 600, k), 40, 0, TAU); c.fillStyle = 'rgba(255,255,255,0.5)'; c.fill(); }
      tap(c, t, T.write - 0.35, 820, 1000);
    } else {             // the doc, one sentence gets written
      c.fillStyle = '#f2f2f7'; c.fillRect(0, 0, W, H);
      rr(c, 0, 0, W, 300, 0, '#ffffff'); txt(c, 'Essay (final) (actually final)', 70, 250, 44, '#000', 700);
      rr(c, 60, 360, W - 120, 1300, 16, '#ffffff');
      txt(c, 'Okay so this essay is about… stuff.', 120, 520, 46, '#1c1c1e');
      const s = 'Stuff, specifically: why we put things off.', k = clamp((t - T.write - 0.4) / 1.1), shown = s.slice(0, Math.round(s.length * k));
      txt(c, shown, 120, 600, 46, '#1c1c1e'); c.font = F(46); cursor(c, t, 124 + c.measureText(shown).width, 600, 46);
      if (t > T.sentence + 0.3) notif(c, t, T.sentence + 0.3, 1200, '✓', UI.green, 'You', 'Started. That was the hard part.', null);
    }
  },
};
SCKIT.scenes.doc.darkStatus = true;
SCKIT.scenes.close.darkStatus = (sc, t) => t >= sc.T.write;
