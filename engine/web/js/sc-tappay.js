// "Tap to Pay Never Sends Your Card Number" (shorts/tap-to-pay): told on the phone that is paying.
// hook (wallet card, its number gets locked: NEVER SENT) -> radio (NFC waves to the reader, ~4 cm ruler) -> ask (reader:
// "who are you?") -> token (phone answers with a stand-in number + one-time code) -> thief (copied code is DECLINED, used)
// -> bank (approved, about a second) -> end (back to the wallet card)
'use strict';

SCKIT.clock = () => '9:41';
const TP_REAL = '4829  1234  5678  9012', TP_TOKEN = '5310  8826  0417  7741', TP_CODE = '8F3A-29C1';

function tpWall(c, t) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b0b10'); g.addColorStop(1, '#16161d'); c.fillStyle = g; c.fillRect(0, 0, W, H);
}
// the card in the wallet; o.lock 0-1 hides the number, o.token shows the stand-in
function tpCard(c, t, x, y, s, o = {}) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 40; c.shadowOffsetY = 16;
  const g = c.createLinearGradient(-430, -270, 430, 270);
  if (o.token) { g.addColorStop(0, '#30d158'); g.addColorStop(1, '#0a7a4a'); } else { g.addColorStop(0, '#5e5ce6'); g.addColorStop(1, '#bf5af2'); }
  rr(c, -430, -270, 860, 540, 44, g); c.shadowBlur = 0; c.shadowOffsetY = 0;
  rr(c, -350, -120, 110, 84, 14, '#e8c46a');
  c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 7; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(-200, -78, 22 + i * 18, -0.7, 0.7); c.stroke(); }
  txt(c, o.token ? 'TOKEN' : 'MY BANK', 360, -190, 38, '#fff', 800, 'right');
  const num = o.token ? TP_TOKEN : TP_REAL;
  txt(c, num, -350, 90, 58, '#fff', 600);
  if (o.lock > 0) {
    c.save(); c.globalAlpha *= o.lock; rr(c, -380, 26, 780, 98, 20, '#14141a');
    txt(c, '🔒  •••• •••• •••• ••••', 0, 92, 54, '#fff', 600, 'center'); c.restore();
  }
  txt(c, o.token ? 'STAND-IN NUMBER' : 'ALEX SMITH', -350, 200, 34, 'rgba(255,255,255,0.85)', 600);
  c.restore();
}
function tpStamp(c, t, at, str, x, y, col, rot = -0.12, size = 92) {
  const k = spring(t, at, 0.35); if (k <= 0) return;
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(lerp(1.8, 1, clamp(k)), lerp(1.8, 1, clamp(k))); c.globalAlpha *= clamp(k * 2);
  c.font = F(size, 900); const w = c.measureText(str).width + 60;
  c.strokeStyle = col; c.lineWidth = 10; rr(c, -w / 2, -size * 0.75, w, size * 1.5, 18); c.stroke();
  txt(c, str, 0, 4, size, col, 900, 'center', 'middle'); c.restore();
}
function tpReader(c, t, x, y, s = 1) {   // the card terminal, seen from the phone
  c.save(); c.translate(x, y); c.scale(s, s);
  rr(c, -200, -260, 400, 520, 50, '#2c2c2e'); rr(c, -160, -220, 320, 200, 24, '#0e1a12');
  txt(c, '$4.50', 0, -110, 70, '#30d158', 700, 'center', 'middle');
  c.strokeStyle = '#fff'; c.lineWidth = 8; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(-30, 110, 26 + i * 22, -0.8, 0.8); c.stroke(); }
  c.restore();
}

// ---------------------------------------------------------------- scenes

function tpHookFrame(c, t, T) {
  tpWall(c, t);
  txt(c, 'Wallet', 70, 260, 80, '#fff', 700);
  const lock = clamp((t - T.never) / 0.3);
  tpCard(c, t, W / 2, 720, 1, { lock });
  txt(c, 'Hold near reader', W / 2, 1180, 46, UI.dim, 600, 'center');
  const ph = (t * 1.2) % 1; c.save(); c.globalAlpha = 1 - ph; c.strokeStyle = UI.blue; c.lineWidth = 8; c.beginPath(); c.arc(W / 2, 1320, 40 + ph * 90, 0, TAU); c.stroke(); c.restore();
  c.beginPath(); c.arc(W / 2, 1320, 40, 0, TAU); c.fillStyle = UI.blue; c.fill(); txt(c, '))) ', W / 2 + 8, 1322, 40, '#fff', 800, 'center', 'middle');
  tpStamp(c, t, T.never + 0.1, 'NEVER SENT', W / 2, 980, UI.red);
}
SCKIT.scenes.hook = {
  prep(sc) { Object.assign(sc.T, { never: cue('never sends'), card: cue('card number') }); },
  sfx(sc, S) { const T = sc.T; S('pin', 0.05, { gain: -14 }); S('slap', T.never, { gain: -10 }); S('stamp', T.never + 0.1, { gain: -9 }); },
  review: (sc) => [0.1, sc.T.never + 0.5, sc.T.card + 0.4],
  draw(c, sc, t) { tpHookFrame(c, t, sc.T); },
};

SCKIT.scenes.radio = {
  prep(sc) { Object.assign(sc.T, { radio: cue('by radio'), cm: cue('centimetres') }); },
  sfx(sc, S) { const T = sc.T; S('zip', T.radio, { gain: -11 }); S('type', T.radio, { dur: T.end - T.radio, gain: -18 }); S('pin', T.cm, { gain: -11 }); },
  review: (sc) => [sc.T.radio + 0.4, sc.T.cm + 0.4],
  cam: (sc, t) => ({ x: W / 2, y: H / 2, s: 1 + 0.04 * clamp((t - sc.T.at) / 2) }),
  draw(c, sc, t, lt) {
    const T = sc.T;
    tpWall(c, t);
    const rise = ease.out(clamp(lt / 0.5));
    tpReader(c, t, W / 2, lerp(2200, 1360, rise), 1);
    tpCard(c, t, W / 2, 520, 0.7, { lock: 1 });
    if (t >= T.radio - 0.1) for (let i = 0; i < 5; i++) { const ph = ((t - T.radio) * 1.4 + i / 5) % 1; c.save(); c.globalAlpha = (1 - ph) * 0.9; c.strokeStyle = UI.teal; c.lineWidth = 10; c.beginPath(); c.arc(W / 2, 760, 60 + ph * 300, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke(); c.restore(); }
    txt(c, 'NFC radio', W / 2, 300, 64, UI.teal, 800, 'center');
    if (t >= T.cm - 0.1) {
      const k = spring(t, T.cm, 0.4); c.save(); c.globalAlpha *= clamp(k * 2);
      c.strokeStyle = UI.yellow; c.lineWidth = 8; c.beginPath(); c.moveTo(900, 860); c.lineTo(900, 1080); c.moveTo(870, 860); c.lineTo(930, 860); c.moveTo(870, 1080); c.lineTo(930, 1080); c.stroke();
      rr(c, 610, 920, 250, 100, 30, 'rgba(255,214,10,0.18)'); txt(c, '~4 cm', 735, 972, 60, UI.yellow, 800, 'center', 'middle'); c.restore();
    }
  },
};

SCKIT.scenes.ask = {
  prep(sc) { Object.assign(sc.T, { who: cue('who are you') }); },
  sfx(sc, S) { const T = sc.T; S('pin', T.who - 0.15, { gain: -10 }); },
  review: (sc) => [sc.T.who + 0.5],
  draw(c, sc, t) {
    const T = sc.T;
    c.fillStyle = UI.bg; c.fillRect(0, 0, W, H);
    rr(c, 0, 0, W, 330, 0, '#121214'); rr(c, 0, 329, W, 2, 0, UI.line);
    c.beginPath(); c.arc(W / 2, 205, 62, 0, TAU); c.fillStyle = '#3a3a3c'; c.fill(); txt(c, '💳', W / 2, 208, 62, '#fff', 400, 'center', 'middle');
    txt(c, 'Card Reader', W / 2, 305, 34, '#fff', 600, 'center');
    if (t < T.who - 0.15) typing(c, t, 50, 420); else bubble(c, t, T.who - 0.15, 'Who are you? 🤔', 'left', 420, { size: 64 });
  },
};

SCKIT.scenes.token = {
  prep(sc) { Object.assign(sc.T, { answers: cue('Your phone answers'), fake: cue('fake'), token: cue('token'), code: cue('secret code'), once: cue('works once') }); },
  sfx(sc, S) { const T = sc.T; S('zip', T.fake, { gain: -11 }); S('pin', T.token, { gain: -10 }); S('zip', T.code, { gain: -11 }); S('stamp', T.once, { gain: -10 }); },
  review: (sc) => [sc.T.fake + 0.5, sc.T.token + 0.4, sc.T.code + 0.5, sc.T.once + 0.4],
  draw(c, sc, t) {
    const T = sc.T;
    c.fillStyle = UI.bg; c.fillRect(0, 0, W, H);
    rr(c, 0, 0, W, 330, 0, '#121214'); rr(c, 0, 329, W, 2, 0, UI.line);
    c.beginPath(); c.arc(W / 2, 205, 62, 0, TAU); c.fillStyle = '#3a3a3c'; c.fill(); txt(c, '💳', W / 2, 208, 62, '#fff', 400, 'center', 'middle');
    txt(c, 'Card Reader', W / 2, 305, 34, '#fff', 600, 'center');
    let y = 380;
    y += bubble(c, t, -1, 'Who are you? 🤔', 'left', y, { size: 56 });
    if (t >= T.fake - 0.2) y += bubble(c, t, T.fake - 0.2, 'Card: ' + TP_TOKEN.replace(/  /g, ' '), 'right', y, { size: 54 });
    if (t >= T.token - 0.05) { const k = spring(t, T.token, 0.4); c.save(); c.globalAlpha *= clamp(k * 2); rr(c, 560, y - 6, 470, 70, 35, 'rgba(48,209,88,0.2)'); txt(c, '↑ a stand-in TOKEN', 1000, y + 40, 40, UI.green, 700, 'right'); c.restore(); y += 90; }
    if (t >= T.code - 0.1) y += bubble(c, t, T.code - 0.1, '🔑 one-time code: ' + TP_CODE, 'right', y, { size: 54, color: '#5e5ce6' });
    if (t >= T.once) tpStamp(c, t, T.once, 'WORKS ONCE', W / 2, Math.min(1400, y + 140), UI.yellow, -0.06, 84);
  },
};

SCKIT.scenes.thief = {
  noStatus: false,
  prep(sc) { Object.assign(sc.T, { thief: cue('A thief'), nothing: cue('gets nothing'), used: cue('used up') }); },
  sfx(sc, S) { const T = sc.T; S('buzz', T.thief + 0.1, { gain: -10 }); S('stamp', T.nothing, { gain: -9 }); S('buzz', T.used, { gain: -11 }); },
  review: (sc) => [sc.T.thief + 0.5, sc.T.nothing + 0.4, sc.T.used + 0.5],
  draw(c, sc, t) {
    const T = sc.T;
    c.fillStyle = '#1a0b0d'; c.fillRect(0, 0, W, H);
    txt(c, '🕵️', W / 2, 520, 240, '#fff', 400, 'center', 'middle');
    notif(c, t, T.thief, 760, '🕵️', '#3a3a3c', 'Stolen data', 'Copied: ' + TP_CODE, 'Trying it at another shop…');
    if (t >= T.nothing - 0.05) { notif(c, t, T.nothing, 980, '✕', UI.red, 'Payment', 'DECLINED', 'This code was already used'); }
    if (t >= T.used - 0.1) {
      const k = spring(t, T.used, 0.4); c.save(); c.globalAlpha *= clamp(k * 2);
      txt(c, TP_CODE, W / 2, 1320, 110, '#8e8e93', 800, 'center', 'middle');
      c.strokeStyle = UI.red; c.lineWidth = 14; c.beginPath(); c.moveTo(W / 2 - 300, 1320); c.lineTo(W / 2 + 300 * clamp(k), 1320); c.stroke(); c.restore();
      tpStamp(c, t, T.used + 0.15, 'USED UP', W / 2, 1460, UI.red, -0.08, 84);
    }
  },
};

SCKIT.scenes.bank = {
  prep(sc) { Object.assign(sc.T, { bank: cue('Your bank'), yes: cue('says yes'), sec: cue('about a second') }); },
  sfx(sc, S) { const T = sc.T; S('type', T.bank, { dur: T.yes - T.bank, gain: -17 }); S('pin', T.yes, { gain: -8 }); S('pin', T.sec + 0.2, { gain: -13 }); },
  review: (sc) => [sc.T.bank + 0.4, sc.T.yes + 0.4, sc.T.sec + 0.5],
  draw(c, sc, t) {
    const T = sc.T, ok = t >= T.yes - 0.05;
    c.fillStyle = ok ? '#06210f' : UI.bg; c.fillRect(0, 0, W, H);
    txt(c, 'My Bank', W / 2, 300, 56, '#fff', 700, 'center');
    const k = ok ? spring(t, T.yes, 0.45) : 0;
    if (!ok) { c.save(); c.translate(W / 2, 800); c.rotate(t * 6); c.strokeStyle = UI.blue; c.lineWidth = 18; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, 130, 0, 4.4); c.stroke(); c.restore(); txt(c, 'Checking code…', W / 2, 1060, 50, UI.dim, 600, 'center'); }
    else { c.save(); c.translate(W / 2, 800); c.scale(k, k); c.beginPath(); c.arc(0, 0, 170, 0, TAU); c.fillStyle = UI.green; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 30; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-70, 0); c.lineTo(-15, 60); c.lineTo(80, -60); c.stroke(); c.restore(); txt(c, 'Approved', W / 2, 1080, 80, '#fff', 800, 'center'); }
    const secs = Math.min(1.0, Math.max(0, (t - T.bank) / (T.yes - T.bank)) * 0.95);
    txt(c, (ok ? '1.0' : secs.toFixed(1)) + ' s', W / 2, 1250, 120, ok ? UI.green : '#fff', 800, 'center');
  },
};

SCKIT.scenes.end = {
  prep(sc) { Object.assign(sc.T, { never: cue('never sends#2') }); },
  sfx(sc, S) { const T = sc.T; S('slap', T.never, { gain: -10 }); S('stamp', T.never + 0.1, { gain: -9 }); },
  review: (sc) => [sc.T.at + 0.5, sc.T.never + 0.5, DURATION - 0.1],
  draw(c, sc, t) { tpHookFrame(c, t, sc.T); },
};
