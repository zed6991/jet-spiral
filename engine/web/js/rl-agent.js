// Reel kit "agent": the HUD for "What does an AI agent actually do?" (shorts/agent-loop).
// One story told in glass panels over the footage: the prompt -> a racing step log -> THINK (plan) -> ACT (browser)
// -> CHECK (results, sold out, re-plan) -> the loop ring -> the approval dialog -> back to the prompt.
'use strict';

const PROMPT = 'Find me the cheapest flight to Tokyo';
const LOG = ['plan_trip("Tokyo")', 'open_browser()', 'goto("flights")', 'fill(from: "SYD")', 'fill(to: "TYO")', 'fill(date: "Fri 14")',
  'click("Search")', 'read_results()', 'sort(price)', 'check(seat_left)', 'SOLD OUT', 'replan(date + 1)', 'fill(date: "Sat 15")',
  'click("Search")', 'read_results()', 'compare(12 fares)', 'check(baggage)', 'check(layover)', 'pick($598)', 'ask_user()'];
let T = {};

RLKIT.prep = () => {
  const q = (s) => cue(s);
  T = {
    type: 0.25, sent: q('and an AI agent'), quietly: q('quietly'), steps: q('steps'), heres: q("Here's"),
    say: q('Say you ask'), find: q('find me'), tokyo: q('Tokyo'), first: q('First'), answer: q("doesn't answer"),
    plan: q('makes a plan'), p1: q('Check the airlines'), p2: q('Compare the'), p3: q('Pick the cheapest'),
    tools: q('uses tools'), browser: q('opens a browser'), dates: q('types in your'), search: q('hits search'), like: q('just like'),
    next: q('Next, it reads'), reads: q('reads what'), sold: q('Sold out'), noprob: q('No problem'), changes: q('It changes'),
    nextday: q('next day'), loops: q('Then it loops'), think: q('Think'), act: q('Act'), check: q('Check#2'), over: q('Over and over'),
    minute: q('in about a'), money: q('And right before'), stops: q('it stops'), asks: q('asks you'), agent: q("That's an AI"),
    brain: q('Not one giant'), fast: q('just a really'), starts: q('And it all'), sentence: q('with one sentence'),
  };
  // sound design: UI clicks for HUD beats, typing under typed text, stamp for SOLD OUT, riser into the loop drop
  const S = (name, t, gain = -16, extra = {}) => sfx('sample', t, { name, gain, ...extra });
  sfx('type', T.type, { dur: 1.3, gain: -24 });
  S('confirmation', T.sent - 0.05, -18);
  for (let i = 0; i < 14; i++) S('tick', T.quietly + i * 0.15 * Math.pow(0.9, i), -24, { v: i });
  S('select', T.say, -19); sfx('type', T.find, { dur: 1.4, gain: -26 });
  S('maximize', T.first, -19); S('select', T.plan, -18);
  [T.p1, T.p2, T.p3].forEach((t, i) => S('pluck', t, -20, { v: i }));
  S('maximize', T.tools, -19); [0, 1, 2].forEach((i) => S('toggle', T.tools + 0.25 + i * 0.12, -22, { v: i }));
  S('open', T.browser, -18); sfx('type', T.dates + 0.05, { dur: 0.9, gain: -24 }); S('click', T.search + 0.3, -14);
  S('maximize', T.next, -19); [0, 1, 2].forEach((i) => S('scroll', T.reads + i * 0.2, -22, { v: i }));
  sfx('stamp', T.sold + 0.05, { gain: -12 }); S('error', T.sold + 0.08, -20);
  S('switch', T.changes, -19); sfx('type', T.changes + 0.5, { dur: 0.6, gain: -26 }); S('confirmation', T.nextday + 0.2, -17);
  sfx('riser', T.loops - 1.6, { dur: 1.6, gain: -17 }); sfx('boom', T.loops, { gain: -12 });
  [T.think, T.act, T.check].forEach((t, i) => S('impactMetal_light', t, -15, { v: i }));
  for (let i = 0; i < 18; i++) S('tick', T.over + i * 0.13, -26, { v: i });
  S('question', T.stops + 0.05, -15); sfx('vibrate', T.asks, { gain: -16, pulses: 2 });
  S('maximize', T.agent, -18); sfx('whooshDown', T.brain + 0.9, { dur: 0.5, gain: -20 }); sfx('boom', T.fast, { gain: -16 });
  sfx('type', T.starts + 0.4, { dur: 1.4, gain: -24 });
};

// ---------------------------------------------------------------- pieces

function stepChip(c, t) {
  const steps = [[T.first, T.tools, '01', 'THINK'], [T.tools, T.next, '02', 'ACT'], [T.next, T.loops - 0.3, '03', 'CHECK']];
  for (const [a, b, n, name] of steps) {
    const k = env(t, a - 0.1, b - 0.15, 0.35, 0.2);
    if (k <= 0) continue;
    c.save(); c.globalAlpha = k;
    const x = 90 - (1 - ease.out(k)) * 60;
    glass(c, x, 250, 420, 92, 46);
    c.save(); c.beginPath(); c.arc(x + 46, 296, 30, 0, TAU); c.fillStyle = UI.accent; c.fill(); c.restore();
    text(c, n, x + 46, 297, 26, { align: 'center', weight: 800, color: UI.ink });
    text(c, 'STEP', x + 92, 280, 20, { weight: 600, color: UI.mute, ls: 4 });
    text(c, name, x + 92, 312, 40, { face: 'Archivo Black', weight: 400, ls: 3 });
    c.restore();
  }
}

function promptBar(c, t, y, a, b, typedA, typedB, o = {}) {
  const k = env(t, a, b, 0.3, 0.25);
  if (k <= 0) return;
  popIn(c, k, W / 2, y, () => {
    glass(c, 70, y - 70, 940, 140, 70, { border: 'rgba(108,242,255,0.55)' });
    typing(c, PROMPT, 130, y, 42, t, typedA, typedB, { weight: 600 });
    // send button
    const sent = o.sent != null && t > o.sent, sk = sent ? 1 + 0.25 * Math.sin(clamp((t - o.sent) / 0.25) * Math.PI) : 1;
    c.save(); c.translate(935, y); c.scale(sk, sk);
    c.beginPath(); c.arc(0, 0, 44, 0, TAU); c.fillStyle = UI.accent; c.fill();
    c.strokeStyle = UI.ink; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 18); c.lineTo(0, -18); c.moveTo(-14, -4); c.lineTo(0, -18); c.lineTo(14, -4); c.stroke();
    c.restore();
  });
}

function stepLog(c, t) {
  const k = env(t, T.sent + 0.1, T.heres - 0.05, 0.3, 0.2);
  if (k <= 0) return;
  popIn(c, k, W / 2, 760, () => {
    glass(c, 90, 470, 900, 600, 34);
    c.save(); c.beginPath(); c.arc(140, 525, 9, 0, TAU); c.fillStyle = UI.good; c.globalAlpha *= 0.5 + 0.5 * Math.abs(Math.sin(t * 5)); c.fill(); c.restore();
    text(c, 'AI AGENT', 162, 526, 26, { weight: 800, ls: 4 });
    text(c, t < T.quietly ? 'starting…' : 'working…', 950, 526, 24, { align: 'right', color: UI.mute, weight: 300 });
    c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(120, 562, 840, 1.5);
    // lines arrive faster and faster after "quietly"
    const lt = Math.max(0, t - T.quietly), n = t < T.quietly ? 1 : Math.min(LOG.length, 1 + Math.floor(Math.pow(lt / (T.heres - T.quietly - 0.2), 1.6) * (LOG.length - 1)));
    c.save(); c.beginPath(); c.rect(90, 570, 900, 380); c.clip();
    const rows = LOG.slice(0, n), lh = 58, scroll = Math.max(0, rows.length - 6) * lh;
    rows.forEach((s, i) => {
      const y = 610 + i * lh - scroll, bad = s === 'SOLD OUT';
      text(c, String(i + 1).padStart(2, '0'), 130, y, 26, { color: 'rgba(244,247,250,0.35)', weight: 600 });
      text(c, (bad ? '✕ ' : '→ ') + s, 190, y, 34, { color: bad ? UI.bad : i === n - 1 ? UI.accent : UI.white, weight: 600 });
    });
    c.restore();
    // step counter
    const steps = Math.round(lerp(1, 38, ease.in(clamp((t - T.quietly) / (T.heres - T.quietly - 0.15)))));
    c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(120, 962, 840, 1.5);
    text(c, 'STEPS TAKEN', 130, 1015, 26, { color: UI.mute, weight: 600, ls: 4 });
    text(c, String(t < T.quietly ? 1 : steps), 950, 1012, 64, { align: 'right', face: 'Archivo Black', weight: 400, color: UI.accent, glow: 'rgba(108,242,255,0.6)' });
  });
}

function title(c, t, lines, a, b, y = 760) {
  const k = env(t, a, b, 0.45, 0.25);
  if (k <= 0) return;
  c.save(); c.globalAlpha = k;
  lines.forEach(([s, size, color], i) => {
    const d = ease.out(clamp((t - a - i * 0.12) / 0.5));
    c.save(); c.globalAlpha *= d;
    text(c, s, W / 2, y + i * size * 1.02 + (1 - d) * 40, size, { align: 'center', face: 'Archivo Black', weight: 400, color: color || '#fff', ls: lerp(24, 2, d), glow: 'rgba(0,0,0,0.6)' });
    c.restore();
  });
  c.restore();
}

function chat(c, t) {
  const k = env(t, T.say - 0.05, T.plan - 0.1, 0.3, 0.25);
  if (k <= 0) return;
  c.save(); c.globalAlpha = k;
  // user bubble, words appear as they are spoken
  const words = PROMPT.split(' '), times = WORDS.filter((w) => w.s >= T.find - 0.02 && w.s <= T.tokyo + 0.02).map((w) => w.s);
  const shown = words.filter((_, i) => t >= (times[i] ?? T.tokyo) - 0.02).join(' ');
  const bk = ease.back(clamp((t - T.say) / 0.35), 1.4);
  c.save(); c.translate(990, 640); c.scale(bk, bk); c.translate(-990, -640);
  glass(c, 250, 560, 740, 190, 40, { tint: 'rgba(108,242,255,0.86)', border: 'rgba(255,255,255,0.4)' });
  text(c, 'YOU', 290, 600, 22, { weight: 800, color: 'rgba(10,14,20,0.6)', ls: 4 });
  font(c, 44, 800);
  if (!shown) {     // before the first word: typing dots
    for (let i = 0; i < 3; i++) { const b = Math.max(0, Math.sin(t * 8 - i * 0.8)); c.beginPath(); c.arc(300 + i * 34, 662 - b * 8, 10, 0, TAU); c.fillStyle = `rgba(10,14,20,${0.35 + 0.5 * b})`; c.fill(); }
  }
  const lines = wrap(c, shown || ' ', 650);
  lines.forEach((ln, i) => text(c, ln, 290, 650 + i * 54, 44, { weight: 800, color: UI.ink }));
  c.restore();
  // agent bubble with thinking dots ("it doesn't answer")
  const ak = ease.back(clamp((t - T.first) / 0.35), 1.4);
  if (t > T.first) {
    c.save(); c.translate(90, 860); c.scale(ak, ak); c.translate(-90, -860);
    glass(c, 90, 800, 520, 130, 40);
    text(c, 'AGENT', 130, 838, 22, { weight: 800, color: UI.mute, ls: 4 });
    for (let i = 0; i < 3; i++) {
      const b = Math.max(0, Math.sin(t * 7 - i * 0.8));
      c.beginPath(); c.arc(140 + i * 40, 888 - b * 10, 11, 0, TAU); c.fillStyle = `rgba(108,242,255,${0.45 + 0.55 * b})`; c.fill();
    }
    text(c, 'thinking', 280, 888, 34, { color: UI.mute, weight: 300 });
    // "doesn't answer": no reply, struck through
    const sk = clamp((t - T.answer - 0.2) / 0.3);
    if (sk > 0) {
      c.save(); c.globalAlpha *= sk;
      chip(c, 'NO ANSWER YET', 380, 975, { fill: UI.warm, size: 24 });
      c.restore();
    }
    c.restore();
  }
  c.restore();
}

function wrap(c, s, maxW) {
  const out = []; let cur = '';
  for (const w of s.split(' ')) { const tr = cur ? cur + ' ' + w : w; if (c.measureText(tr).width > maxW && cur) { out.push(cur); cur = w; } else cur = tr; }
  if (cur) out.push(cur);
  return out;
}

function planCard(c, t) {
  const k = env(t, T.plan - 0.05, T.tools - 0.15, 0.35, 0.25);
  if (k <= 0) return;
  popIn(c, k, W / 2, 760, () => {
    glass(c, 110, 480, 860, 560, 36);
    text(c, 'PLAN', 160, 545, 30, { weight: 800, color: UI.accent, ls: 6 });
    text(c, 'Tokyo · cheapest', 920, 545, 26, { align: 'right', color: UI.mute, weight: 300 });
    c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(150, 585, 780, 1.5);
    const items = [['Check the airlines', T.p1], ['Compare the prices', T.p2], ['Pick the cheapest', T.p3]];
    items.forEach(([s, at], i) => {
      const ik = ease.out(clamp((t - at + 0.1) / 0.35)), y = 670 + i * 125;
      if (ik <= 0) { c.save(); c.globalAlpha *= 0.25; text(c, '·  ·  ·', 230, y, 34, { color: UI.mute }); c.restore(); return; }
      const active = t >= at - 0.1 && (i === 2 || t < items[i + 1][1] - 0.1);
      c.save(); c.globalAlpha *= ik; c.translate((1 - ik) * 50, 0);
      if (active) { c.save(); c.beginPath(); c.roundRect(140, y - 50, 800, 100, 22); c.fillStyle = 'rgba(108,242,255,0.14)'; c.fill(); c.restore(); }
      c.save(); c.beginPath(); c.roundRect(170, y - 24, 48, 48, 12); c.lineWidth = 3; c.strokeStyle = active ? UI.accent : 'rgba(255,255,255,0.5)'; c.stroke(); c.restore();
      text(c, String(i + 1), 194, y + 1, 26, { align: 'center', weight: 800, color: active ? UI.accent : UI.mute });
      text(c, s, 250, y, 46, { weight: 800, color: active ? '#fff' : 'rgba(244,247,250,0.8)' });
      c.restore();
    });
  });
}

function tools(c, t) {
  const k = env(t, T.tools - 0.05, T.next - 0.15, 0.3, 0.25);
  if (k <= 0) return;
  c.save(); c.globalAlpha = k;
  // three tool tiles; the browser tile opens into a window
  const names = [['Browser', 'globe'], ['Keyboard', 'keys'], ['Search', 'search']];
  const open = ease.inOut(clamp((t - T.browser) / 0.45));
  names.forEach(([n, ic], i) => {
    const tk = ease.back(clamp((t - T.tools - 0.25 - i * 0.12) / 0.35), 2);
    if (tk <= 0) return;
    const x = 150 + i * 280, y = 430 - open * 30;
    const active = (i === 0 && t > T.browser && t < T.dates) || (i === 1 && t > T.dates && t < T.search) || (i === 2 && t > T.search);
    c.save(); c.translate(x + 110, y + 90); c.scale(tk * (1 - open * 0.3), tk * (1 - open * 0.3)); c.translate(-(x + 110), -(y + 90));
    glass(c, x, y, 220, 180, 30, { border: active ? UI.accent : undefined, tint: active ? 'rgba(20,60,70,0.75)' : undefined });
    c.strokeStyle = active ? UI.accent : '#fff'; c.fillStyle = c.strokeStyle; c.lineWidth = 5; c.lineCap = 'round'; c.lineJoin = 'round';
    ICON[ic](c, x + 110, y + 75, 70);
    text(c, n, x + 110, y + 148, 26, { align: 'center', weight: 600, color: active ? UI.accent : UI.mute });
    c.restore();
  });
  if (open > 0) browserWin(c, t, open);
  c.restore();
}

function browserWin(c, t, open) {
  const x = 90, y = 640, w = 900, h = 560 * open;
  c.save(); c.globalAlpha *= clamp(open * 2);
  glass(c, x, y, w, Math.max(60, h), 30);
  c.beginPath(); c.roundRect(x, y, w, Math.max(60, h), 30); c.clip();
  ['#ff5f57', '#febc2e', '#28c840'].forEach((col, i) => { c.beginPath(); c.arc(x + 40 + i * 30, y + 38, 9, 0, TAU); c.fillStyle = col; c.fill(); });
  c.save(); c.beginPath(); c.roundRect(x + 150, y + 16, 680, 44, 22); c.fillStyle = 'rgba(255,255,255,0.08)'; c.fill(); c.restore();
  text(c, 'flights.search / sydney → tokyo', x + 180, y + 39, 24, { color: UI.mute, weight: 300 });
  // form
  const field = (label, val, fx, fy, fw, hot) => {
    c.save(); c.beginPath(); c.roundRect(fx, fy, fw, 110, 20); c.fillStyle = hot ? 'rgba(108,242,255,0.12)' : 'rgba(255,255,255,0.06)'; c.fill();
    c.lineWidth = 2; c.strokeStyle = hot ? UI.accent : 'rgba(255,255,255,0.14)'; c.stroke(); c.restore();
    text(c, label, fx + 26, fy + 32, 20, { color: UI.mute, weight: 800, ls: 3 });
    return [fx + 26, fy + 76];
  };
  let [tx, ty] = field('FROM', '', x + 40, y + 100, 395, false); text(c, 'Sydney', tx, ty, 42, { weight: 800 });
  [tx, ty] = field('TO', '', x + 465, y + 100, 395, false); text(c, 'Tokyo', tx, ty, 42, { weight: 800 });
  const dateHot = t > T.dates - 0.1 && t < T.search;
  [tx, ty] = field('DATE', '', x + 40, y + 240, 820, dateHot);
  if (t > T.dates) typing(c, 'Fri 14 Nov', tx, ty, 42, t, T.dates + 0.05, T.dates + 0.8, { weight: 800, caret: dateHot });
  // search button + click
  const bx = x + 40, by = y + 385, bw = 820, bh = 110;
  const press = t > T.search + 0.3 ? 1 - 0.06 * Math.sin(clamp((t - T.search - 0.3) / 0.2) * Math.PI) : 1;
  c.save(); c.translate(bx + bw / 2, by + bh / 2); c.scale(press, press); c.translate(-(bx + bw / 2), -(by + bh / 2));
  c.beginPath(); c.roundRect(bx, by, bw, bh, 24); c.fillStyle = UI.accent; c.fill();
  const searching = t > T.search + 0.45;
  text(c, searching ? 'Searching' + '.'.repeat(1 + (Math.floor(t * 4) % 3)) : 'Search flights', bx + bw / 2, by + bh / 2 + 1, 40, { align: 'center', weight: 800, color: UI.ink });
  c.restore();
  if (t > T.search + 0.3) {      // click ripple
    const r = clamp((t - T.search - 0.3) / 0.5);
    c.beginPath(); c.arc(bx + bw * 0.62, by + bh * 0.55, 30 + r * 120, 0, TAU); c.strokeStyle = `rgba(255,255,255,${0.7 * (1 - r)})`; c.lineWidth = 4; c.stroke();
  }
  c.restore();
  // cursor glides to the date field, then to the button
  const cx = t < T.search ? lerp(x + 700, x + 300, ease.inOut(clamp((t - T.browser - 0.3) / 0.6))) : lerp(x + 300, bx + bw * 0.62, ease.inOut(clamp((t - T.search) / 0.3)));
  const cy = t < T.search ? lerp(y + 520, y + 290, ease.inOut(clamp((t - T.browser - 0.3) / 0.6))) : lerp(y + 290, by + bh * 0.55, ease.inOut(clamp((t - T.search) / 0.3)));
  if (open > 0.9) ICON.cursor(c, cx, cy, 54);
}

function results(c, t) {
  const k = env(t, T.next - 0.05, T.loops - 0.45, 0.35, 0.2);
  if (k <= 0) return;
  popIn(c, k, W / 2, 760, () => {
    glass(c, 90, 430, 900, 700, 36);
    text(c, 'RESULTS', 140, 492, 28, { weight: 800, color: UI.accent, ls: 6 });
    const replan = t > T.changes;
    const day = replan ? 'Sat 15 Nov' : 'Fri 14 Nov';
    if (replan) {
      // date swap: old date struck through, new one typed
      text(c, 'Fri 14', 700, 492, 26, { color: UI.mute, weight: 600 });
      const sk = clamp((t - T.changes - 0.1) / 0.3);
      c.fillStyle = UI.bad; c.fillRect(696, 490, 80 * sk, 4);
      typing(c, 'Sat 15', 800, 492, 26, t, T.changes + 0.45, T.changes + 0.9, { weight: 800, color: UI.good, caret: false });
    } else text(c, 'SYD → TYO · ' + day, 940, 492, 26, { align: 'right', color: UI.mute, weight: 300 });
    c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(130, 530, 820, 1.5);
    const rows = [['$612', '9h 50m', 'cheapest'], ['$684', '10h 05m', ''], ['$731', '11h 20m', '']];
    const swap = ease.inOut(clamp((t - T.nextday - 0.1) / 0.4));
    rows.forEach(([p, d, tag], i) => {
      const rk = ease.out(clamp((t - T.reads - i * 0.2) / 0.35)), y = 620 + i * 150;
      if (rk <= 0) return;
      c.save(); c.globalAlpha *= rk * (i === 0 ? 1 - swap : 1); c.translate((1 - rk) * 60, 0);
      const sold = i === 0 && t > T.sold + 0.05;
      c.save(); c.beginPath(); c.roundRect(120, y - 60, 840, 120, 24); c.fillStyle = i === 0 ? (sold ? 'rgba(255,77,94,0.12)' : 'rgba(108,242,255,0.12)') : 'rgba(255,255,255,0.05)'; c.fill(); c.restore();
      c.strokeStyle = UI.white; c.fillStyle = sold ? 'rgba(244,247,250,0.4)' : UI.white; ICON.plane(c, 185, y, 46);
      text(c, p, 250, y, 56, { face: 'Archivo Black', weight: 400, color: sold ? 'rgba(244,247,250,0.4)' : '#fff' });
      text(c, d + ' · ' + 'Fri 14', 480, y, 30, { color: UI.mute, weight: 300 });
      if (tag && !sold) chip(c, 'CHEAPEST', 868, y, { fill: UI.accent, size: 20, align: 'center' });
      if (sold) {
        const s = clamp((t - T.sold - 0.05) / 0.16), sc = lerp(2.2, 1, ease.out(s));
        c.save(); c.globalAlpha *= s; c.translate(760, y); c.rotate(-0.12); c.scale(sc, sc);
        c.lineWidth = 6; c.strokeStyle = UI.bad; c.beginPath(); c.roundRect(-150, -42, 300, 84, 10); c.stroke();
        text(c, 'SOLD OUT', 0, 2, 48, { align: 'center', face: 'Archivo Black', weight: 400, color: UI.bad, ls: 2 });
        c.restore();
      }
      c.restore();
    });
    // reading scan bar
    if (t > T.reads && t < T.sold) {
      const sy = 560 + ((t - T.reads) / (T.sold - T.reads)) * 470;
      const g = c.createLinearGradient(0, sy - 40, 0, sy + 4); g.addColorStop(0, 'rgba(108,242,255,0)'); g.addColorStop(1, 'rgba(108,242,255,0.35)');
      c.fillStyle = g; c.fillRect(110, sy - 40, 860, 44); c.fillStyle = UI.accent; c.fillRect(110, sy, 860, 2);
    }
    // the new fare slides into the top row
    if (swap > 0) {
      const y = 620;
      c.save(); c.globalAlpha *= swap; c.translate((1 - swap) * -60, 0);
      c.save(); c.beginPath(); c.roundRect(120, y - 60, 840, 120, 24); c.fillStyle = 'rgba(91,255,158,0.16)'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = UI.good; c.stroke(); c.restore();
      c.fillStyle = UI.good; ICON.plane(c, 185, y, 46);
      text(c, '$598', 250, y, 56, { face: 'Archivo Black', weight: 400, color: UI.good });
      text(c, '9h 45m · Sat 15', 480, y, 30, { color: UI.mute, weight: 300 });
      c.strokeStyle = UI.good; c.lineWidth = 7; c.lineCap = 'round'; ICON.check(c, 920, y, 46);
      c.restore();
    }
    // "No problem": re-plan chip
    const nk = env(t, T.noprob, T.nextday + 0.2, 0.25, 0.25);
    if (nk > 0) { c.save(); c.globalAlpha *= nk; chip(c, '↻  RE-PLANNING', W / 2, 1080, { fill: UI.warm, size: 26, align: 'center' }); c.restore(); }
  });
}

function loopRing(c, t, a, b, o = {}) {
  const k = env(t, a, b, 0.4, 0.3);
  if (k <= 0) return;
  const cx = W / 2, cy = o.cy || 790, r = o.r || 270;
  const draw = ease.out(clamp((t - a) / 0.45));
  // comet speed ramps up through "over and over"
  const speedUp = o.fast ? 1 : clamp((t - T.over) / (T.minute - T.over));
  const phase = o.fast ? (t - a) * 2.4 : (t - a) * lerp(0.35, 2.2, ease.in(speedUp)) + Math.pow(Math.max(0, t - T.over), 2) * 0.6;
  // pops in on the beat: scale up from 60% with a little overshoot
  const pk = ease.back(clamp((t - a) / 0.4), 1.8);
  c.save(); c.globalAlpha = k;
  c.translate(cx, cy); c.scale(lerp(0.6, 1, pk), lerp(0.6, 1, pk)); c.translate(-cx, -cy);
  glass(c, cx - r - 120, cy - r - 120, (r + 120) * 2, (r + 120) * 2, r + 120, { tint: 'rgba(8,12,18,0.45)' });
  c.lineCap = 'round';
  c.beginPath(); c.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + TAU * draw); c.lineWidth = 6; c.strokeStyle = 'rgba(108,242,255,0.35)'; c.stroke();
  // comet with tail
  if (draw >= 1) {
    const head = -Math.PI / 2 + phase * TAU;
    for (let i = 0; i < 40; i++) {      // tail: short arc segments fading and thinning behind the head
      const a0 = head - (i + 1) * 0.022, a1 = head - i * 0.022;
      c.beginPath(); c.arc(cx, cy, r, a0, a1); c.lineWidth = 16 * (1 - i / 40) + 2;
      c.strokeStyle = `rgba(108,242,255,${(1 - i / 40) * 0.85})`; c.stroke();
    }
    c.save(); c.shadowColor = UI.accent; c.shadowBlur = 30;
    c.beginPath(); c.arc(cx + Math.cos(head) * r, cy + Math.sin(head) * r, 13, 0, TAU); c.fillStyle = '#fff'; c.fill(); c.restore();
  }
  // nodes
  const nodes = [['THINK', -Math.PI / 2, T.think], ['ACT', Math.PI / 6, T.act], ['CHECK', (5 * Math.PI) / 6, T.check]];
  nodes.forEach(([n, ang, at], i) => {
    const nk = ease.back(clamp((t - a - 0.08 - i * 0.07) / 0.3), 2);
    const hot = !o.fast && t >= at - 0.05 && t < at + 0.5;
    const pulse = hot ? 1 + 0.22 * (1 - ease.out(clamp((t - at + 0.05) / 0.4))) : 1;
    const nx = cx + Math.cos(ang) * r, ny = cy + Math.sin(ang) * r;
    c.save(); c.translate(nx, ny); c.scale(nk * pulse, nk * pulse);
    c.beginPath(); c.roundRect(-120, -48, 240, 96, 48);
    c.fillStyle = hot ? UI.accent : 'rgba(12,16,24,0.92)'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = UI.accent; c.stroke();
    if (hot) { c.save(); c.shadowColor = UI.accent; c.shadowBlur = 40; c.fill(); c.restore(); }
    text(c, n, 0, 2, 36, { align: 'center', face: 'Archivo Black', weight: 400, color: hot ? UI.ink : '#fff', ls: 2 });
    c.restore();
  });
  // centre readout
  if (o.fast) {
    text(c, 'LOOP', cx, cy - 10, 84, { align: 'center', face: 'Archivo Black', weight: 400, color: '#fff', glow: 'rgba(108,242,255,0.7)', ls: 6 });
  } else if (t > T.over - 0.1) {
    const laps = Math.round(lerp(1, 36, ease.in(clamp((t - T.over) / (T.money - T.over - 0.3)))));
    text(c, '×' + laps, cx, cy - 20, 110, { align: 'center', face: 'Archivo Black', weight: 400, color: UI.accent, glow: 'rgba(108,242,255,0.7)' });
    const secs = Math.min(58, Math.floor(lerp(0, 58, clamp((t - T.over) / (T.money - T.over - 0.2)))));
    text(c, `0:${String(secs).padStart(2, '0')}`, cx, cy + 70, 40, { align: 'center', weight: 600, color: UI.mute, ls: 3 });
  }
  c.restore();
}

function approval(c, t) {
  const k = env(t, T.money - 0.05, T.agent - 0.1, 0.35, 0.25);
  if (k <= 0) return;
  popIn(c, k, W / 2, 780, () => {
    glass(c, 110, 470, 860, 640, 40);
    c.fillStyle = UI.accent; ICON.plane(c, 180, 550, 56);
    text(c, 'SYD → TOKYO', 230, 552, 34, { weight: 800, ls: 2 });
    text(c, 'Sat 15 Nov · 9h 45m', 230, 595, 26, { weight: 300, color: UI.mute });
    text(c, '$598', 920, 565, 70, { align: 'right', face: 'Archivo Black', weight: 400, color: '#fff' });
    c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(150, 650, 780, 1.5);
    const stop = t > T.stops;
    if (!stop) {
      // the agent heads for "Pay"
      c.save(); c.beginPath(); c.roundRect(150, 920, 780, 120, 28); c.fillStyle = UI.accent; c.fill(); c.restore();
      text(c, 'Pay $598', 540, 981, 44, { align: 'center', weight: 800, color: UI.ink });
      text(c, 'Booking…', 540, 760, 40, { align: 'center', weight: 300, color: UI.mute });
      const p = ease.inOut(clamp((t - T.money - 0.3) / (T.stops - T.money - 0.3)));
      ICON.cursor(c, lerp(820, 600, p), lerp(1180, 990, p), 54);
    } else {
      const sk = ease.back(clamp((t - T.stops) / 0.3), 2);
      c.save(); c.translate(540, 760); c.scale(sk, sk);
      c.beginPath(); c.arc(0, -10, 52, 0, TAU); c.fillStyle = UI.warm; c.fill();
      c.fillStyle = UI.ink; c.fillRect(-14, -36, 9, 52); c.fillRect(5, -36, 9, 52);   // pause glyph
      c.restore();
      text(c, 'Book this flight?', 540, 840, 48, { align: 'center', weight: 800 });
      const ak = ease.out(clamp((t - T.asks) / 0.3));
      c.save(); c.globalAlpha *= ak;
      c.save(); c.beginPath(); c.roundRect(150, 920, 370, 120, 28); c.fillStyle = 'rgba(255,255,255,0.08)'; c.fill(); c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,0.3)'; c.stroke(); c.restore();
      text(c, 'Not yet', 335, 981, 40, { align: 'center', weight: 600 });
      const glow = 0.5 + 0.5 * Math.sin((t - T.asks) * 6);
      c.save(); c.beginPath(); c.roundRect(560, 920, 370, 120, 28); c.fillStyle = UI.good; c.shadowColor = UI.good; c.shadowBlur = 20 + glow * 30; c.fill(); c.restore();
      text(c, 'Approve', 745, 981, 40, { align: 'center', weight: 800, color: UI.ink });
      c.restore();
      chip(c, 'WAITING FOR YOU', 540, 1170, { fill: UI.warm, size: 24, align: 'center' });
    }
  });
}

function brainLine(c, t) {
  // "That's an AI agent." -> "Not one giant brain..." (struck through) -> "just a really fast loop."
  title(c, t, [['THAT\'S AN', 70, '#fff'], ['AI AGENT', 150, UI.accent]], T.agent - 0.05, T.brain - 0.1, 700);
  const k = env(t, T.brain - 0.05, T.fast - 0.05, 0.35, 0.25);
  if (k > 0) {
    c.save(); c.globalAlpha = k;
    text(c, 'ONE GIANT', W / 2, 700, 92, { align: 'center', face: 'Archivo Black', weight: 400, glow: 'rgba(0,0,0,0.6)' });
    text(c, 'BRAIN', W / 2, 830, 170, { align: 'center', face: 'Archivo Black', weight: 400, glow: 'rgba(0,0,0,0.6)' });
    const s = ease.out(clamp((t - T.brain - 0.75) / 0.25));
    c.save(); c.translate(W / 2, 770); c.rotate(-0.08); c.fillStyle = UI.bad; c.fillRect(-380, -10, 760 * s, 20); c.restore();
    c.restore();
  }
}

RLKIT.draw = (c, t) => {
  promptBar(c, t, 1000, T.type - 0.2, T.sent + 0.05, T.type, T.sent - 0.15, { sent: T.sent - 0.1 });
  stepLog(c, t);
  title(c, t, [['INSIDE', 90, '#fff'], ['AN AI AGENT', 118, UI.accent]], T.heres, T.say - 0.1, 720);
  chat(c, t);
  stepChip(c, t);
  planCard(c, t);
  tools(c, t);
  results(c, t);
  loopRing(c, t, T.loops, T.money - 0.1);
  approval(c, t);
  brainLine(c, t);
  loopRing(c, t, T.fast - 0.05, T.starts - 0.1, { fast: true });
  promptBar(c, t, 1000, T.starts - 0.05, Infinity, T.starts + 0.3, T.sentence + 0.4, { sent: END_HIT });
};
