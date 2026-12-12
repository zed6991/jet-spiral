// Flydubai FZ1073 kit for the mograph style (short.json "kit": "fz"): the 30 Sep 2026 cockpit attack.
// Scene types (every extra field is a narration cue):
//   fzHook    {saudi, falls, three}                 horizon at cruise, altitude tape, the fall
//   fzTitle   {}                                    flight strip FZ1073 DXB -> TLV (bar wipe in)
//   fzRoute   {leaves, dubai, tel, people, hours, border}   globe route, seat map, flight clock, border callout
//   fzCockpit {copilot, attacks, axe, controls}     top-down cockpit schematic (prosecutors' account)
//   fzPlunge  {from, seventeen, under}              altitude profile chart (reported ADS-B data)
//   fzSquawk  {transponder, code, hijack}           transponder 7700 -> 7500
//   fzDoor    {unlock, rush, pin, down}             cockpit schematic: door opens, people rush in
//   fzLand    {take, land, tabuk, everyone}         diversion to Tabuk, seat map turns green
//   fzProbe   {six, oman, banned, extremist}        six investigating countries, Oman's reported ban
//   fzOutro   {}                                    the cockpit door, question
'use strict';

MGKIT.highlights = [
  { names: ['United Arab Emirates'], color: [1.0, 0.42, 0.08] },
  { names: ['Saudi Arabia'], color: [0.95, 0.70, 0.22] },
  { names: ['Israel'], color: [0.20, 0.55, 1.0] },
  { names: ['Oman'], color: [1.0, 0.10, 0.22] },
];
MGKIT.detail = { box: [32, 25, 42, 34], ppd: 200 };
// opening shot: low over the Earth, the limb as a glowing horizon
MGKIT.cam0 = { lon: 41, lat: -6, dist: 1.36, cx: 540, cy: 4880, roll: -5, dim: 1 };

const DXB = [55.36, 25.25], TLV = [34.89, 32.01], TBK = [36.62, 28.37], INC = [37.9, 29.75];
const ROUTE = spline([DXB, [52.6, 25.95], [48.6, 27.05], [44.2, 28.35], [40.8, 29.2], INC, [36.4, 30.85], TLV], 12);
const INC_F = (() => { let bi = 0, bd = 1e9; ROUTE.forEach(([lo, la], i) => { const d = (lo - INC[0]) ** 2 + (la - INC[1]) ** 2; if (d < bd) { bd = d; bi = i; } }); return bi / (ROUTE.length - 1); })();
const DIVERT = spline([INC, [37.75, 29.35], [37.3, 28.85], [36.9, 28.5], TBK], 12);
const RED = C.red, AMB = C.amber, CY = C.cyan, GRN = C.green;

// reported ADS-B profile (seconds after 05:19:00 UTC, feet); the chart labels it approximate
const PROFILE = [[0, 34000], [118, 34000], [124, 33000], [160, 17000], [175, 18600], [200, 21750], [235, 18000], [270, 15200], [300, 15000]];
const profAlt = (s) => { for (let i = 1; i < PROFILE.length; i++) if (s <= PROFILE[i][0]) { const [a, b] = [PROFILE[i - 1], PROFILE[i]]; return lerp(a[1], b[1], ease.inOutSine(inv(a[0], b[0], s))); } return PROFILE[PROFILE.length - 1][1]; };
const FZ = {};  // shared cue times, filled by the scenes' sfx() at init

// video time -> profile seconds during the plunge chart (piecewise linear between narration cues)
function chartS(t) {
  const k = FZ.chart; if (!k) return 0;
  const pts = [[k.a, 60], [k.drop, 120], [k.low, 160], [k.end, 300]];
  if (t <= pts[0][0]) return 60;
  for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], inv(pts[i - 1][0], pts[i][0], t));
  return 300;
}
function flightAlt(t) {
  if (!FZ.leaves) return 34000;
  if (t < FZ.leaves) return 0;
  if (t < FZ.chart?.a) return 34000 * ease.inOutSine(inv(FZ.leaves, FZ.leaves + 2.6, t));
  if (t < FZ.chart?.end) return profAlt(chartS(t));
  if (t < FZ.descend) return 15000;
  return 15000 * (1 - ease.inOutSine(inv(FZ.descend, FZ.touch, t)));
}
function flightClock(t) {  // minutes after departure
  if (!FZ.leaves || t < FZ.leaves) return 0;
  if (t < FZ.hours) return 136 * inv(FZ.leaves, FZ.hours, t);
  if (t < FZ.chart?.a) return 136;
  if (t < FZ.chart?.end) return 135 + chartS(t) / 60;
  if (t < FZ.descend) return 140;
  return lerp(140, 220, inv(FZ.descend, FZ.touch, t));
}
const hm = (m) => `${Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, '0')}`;

// ---------------------------------------------------------------- drawing helpers

const fadeOut = (t, at, d = 0.35) => 1 - prog(t, at, at + d, ease.in);
function panelBox(c, x, y, w, h, k, o = {}) {
  if (k <= 0) return;
  c.save(); c.globalAlpha *= clamp(k * 1.6);
  const e = (1 - ease.outQuint(clamp(k))) * 40;
  c.beginPath(); c.roundRect(x, y + e, w, h, o.r ?? 24);
  c.fillStyle = o.bg || 'rgba(4,8,22,0.78)'; c.fill();
  c.lineWidth = 2; c.strokeStyle = o.line || 'rgba(120,170,255,0.22)'; c.stroke();
  c.restore();
  if (o.brackets !== false) brackets(c, x, y + e, w, h, k, o.accent || CY, 28, 4);
}
function kick2(c, str, x, y, t, at, col = CY, align = 'center', size = 26) {
  if (t < at) return;
  const k = prog(t, at, at + 0.4, ease.outQuint);
  c.save(); c.globalAlpha *= k;
  const w = measure(c, str, { size, weight: 800, ls: 6 });
  const x0 = align === 'left' ? x : align === 'right' ? x - w : x - w / 2;
  c.fillStyle = col; c.fillRect(x0 - 28, y - 4, 14 * k, 8);
  tx(c, str, x0, y, { size, weight: 800, ls: 6, color: col, align: 'left' });
  c.restore();
}
// side-view airliner, nose +x, unit ~ 200px long
function sideJet(c, s, col, glow) {
  c.save(); c.scale(s, s); c.fillStyle = col;
  if (glow) { c.shadowColor = glow; c.shadowBlur = 30; }
  c.beginPath();
  c.moveTo(100, 2); c.quadraticCurveTo(104, -8, 88, -12); c.lineTo(-70, -12); c.lineTo(-96, -48); c.lineTo(-108, -48);
  c.lineTo(-100, -10); c.quadraticCurveTo(-104, 4, -92, 8); c.lineTo(84, 10); c.quadraticCurveTo(100, 10, 100, 2); c.fill();
  c.beginPath(); c.moveTo(10, 2); c.lineTo(-34, 30); c.lineTo(-48, 30); c.lineTo(-20, 2); c.fill();          // wing
  c.beginPath(); c.roundRect(-6, 10, 34, 12, 6); c.fill();                                                   // engine
  c.beginPath(); c.moveTo(-84, -2); c.lineTo(-104, 10); c.lineTo(-112, 10); c.lineTo(-96, -4); c.fill();      // stabiliser
  c.shadowBlur = 0; c.fillStyle = 'rgba(3,6,15,0.85)';
  for (let i = 0; i < 9; i++) c.fillRect(60 - i * 14, -5, 6, 4);                                            // windows
  c.restore();
}
// pilot cap icon (front), unit ~ 100px
function capIcon(c, s, col) {
  c.save(); c.scale(s, s); c.fillStyle = col;
  c.beginPath(); c.ellipse(0, -10, 46, 26, 0, Math.PI, TAU); c.fill();
  c.beginPath(); c.roundRect(-48, -12, 96, 18, 6); c.fill();
  c.beginPath(); c.moveTo(-40, 6); c.quadraticCurveTo(0, 30, 40, 6); c.lineTo(30, 6); c.quadraticCurveTo(0, 20, -30, 6); c.fill();
  c.fillStyle = '#05070f'; c.beginPath(); c.moveTo(-10, -22); c.lineTo(0, -32); c.lineTo(10, -22); c.lineTo(0, -16); c.fill();
  c.restore();
}
// padlock, unit ~ 100px; open 0-1 lifts the shackle
function lockIcon(c, s, col, open = 0) {
  c.save(); c.scale(s, s); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 11; c.lineCap = 'round';
  const lift = open * 26;
  c.save(); c.translate(open * 22, -lift);
  c.beginPath(); c.moveTo(-26, -6); c.lineTo(-26, -30); c.arc(0, -30, 26, Math.PI, 0); c.lineTo(26, open > 0.5 ? -24 : -6); c.stroke();
  c.restore();
  c.beginPath(); c.roundRect(-42, -8, 84, 66, 12); c.fill();
  c.fillStyle = '#05070f'; c.beginPath(); c.arc(0, 18, 9, 0, TAU); c.fill(); c.fillRect(-4, 18, 8, 20);
  c.restore();
}
// 7-segment digit (transponder display)
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g' };
function segDigit(c, d, x, y, w, h, on, off) {
  const L = { a: [[0, 0], [1, 0]], b: [[1, 0], [1, 0.5]], c: [[1, 0.5], [1, 1]], d: [[0, 1], [1, 1]], e: [[0, 0.5], [0, 1]], f: [[0, 0], [0, 0.5]], g: [[0, 0.5], [1, 0.5]] };
  c.save(); c.lineCap = 'round'; c.lineWidth = w * 0.17;
  for (const [k, [[x0, y0], [x1, y1]]] of Object.entries(L)) {
    const lit = (SEG[d] || '').includes(k), sk = 0.12 * h;  // slight italic skew
    c.strokeStyle = lit ? on : off;
    if (lit) { c.shadowColor = on; c.shadowBlur = 22; } else c.shadowBlur = 0;
    const px = (u, v) => [x + u * w - v * sk + sk * 0.5, y + v * h];
    const [ax, ay] = px(x0, y0), [bx, by] = px(x1, y1), gx = (bx - ax) * 0.12, gy = (by - ay) * 0.12;
    c.beginPath(); c.moveTo(ax + gx, ay + gy); c.lineTo(bx - gx, by - gy); c.stroke();
  }
  c.restore();
}

// ---------------------------------------------------------------- 737 seat map (illustrative)

const ROWS = 29;
function seatMap(c, cx, cy, s, t, o) {
  // o: {inAt, fillAt, fillDur, greenAt, outAt}
  const k = prog(t, o.inAt, o.inAt + 0.5, ease.outQuint) * (o.outAt != null ? fadeOut(t, o.outAt) : 1);
  if (k <= 0) return;
  c.save(); c.translate(cx, cy + (1 - k) * 60); c.scale(s, s); c.globalAlpha *= k;
  const pitch = 15, half = (ROWS * pitch) / 2;
  // fuselage outline (nose up)
  c.beginPath();
  c.moveTo(-62, -half - 10); c.bezierCurveTo(-62, -half - 90, 62, -half - 90, 62, -half - 10);
  c.lineTo(62, half + 20); c.bezierCurveTo(62, half + 80, 18, half + 110, 0, half + 120); c.bezierCurveTo(-18, half + 110, -62, half + 80, -62, half + 20); c.closePath();
  c.fillStyle = 'rgba(8,16,40,0.85)'; c.fill(); c.lineWidth = 3; c.strokeStyle = 'rgba(51,224,255,0.55)'; c.stroke();
  // wings
  c.beginPath(); c.moveTo(62, -20); c.lineTo(200, 70); c.lineTo(200, 92); c.lineTo(62, 50);
  c.moveTo(-62, -20); c.lineTo(-200, 70); c.lineTo(-200, 92); c.lineTo(-62, 50); c.strokeStyle = 'rgba(51,224,255,0.3)'; c.stroke();
  // cockpit
  c.beginPath(); c.moveTo(-40, -half - 34); c.quadraticCurveTo(0, -half - 62, 40, -half - 34); c.strokeStyle = 'rgba(255,179,31,0.7)'; c.stroke();
  let n = 0;
  for (let r = 0; r < ROWS; r++) for (let j = 0; j < 6; j++) {
    const x = (j < 3 ? -48 + j * 14 : 20 + (j - 3) * 14), y = -half + r * pitch + 6;
    const fillT = o.fillAt + (n / (ROWS * 6)) * o.fillDur;
    const on = prog(t, fillT, fillT + 0.12);
    const gT = o.greenAt != null ? o.greenAt + (r / ROWS) * 0.9 : Infinity;
    const g = prog(t, gT, gT + 0.2);
    c.beginPath(); c.roundRect(x, y, 10, 10, 2.5);
    c.fillStyle = g > 0 ? `rgba(43,255,154,${0.35 + 0.65 * g})` : on > 0 ? `rgba(51,224,255,${0.3 + 0.7 * on})` : 'rgba(140,170,220,0.14)';
    if (g > 0.5 || (on > 0 && on < 1)) { c.shadowColor = g > 0 ? GRN : CY; c.shadowBlur = 14; } else c.shadowBlur = 0;
    c.fill();
    n++;
  }
  c.restore();
}

// ---------------------------------------------------------------- top-down cockpit schematic

// st: {draw (0-1 line draw-on), capt, fo (0-1 alert), axe, ctrl, door (0-1 open), lock, rush, pin, hurt}
function cockpit(c, cx, cy, s, t, st) {
  const A0 = c.globalAlpha;  // the caller's fade; draw-on alphas multiply it
  c.save(); c.translate(cx, cy); c.scale(s, s);
  const d = st.draw ?? 1, line = (a, col = 'rgba(51,224,255,0.85)', w = 4) => { c.globalAlpha = A0 * clamp(d * 1.5 - a); c.strokeStyle = col; c.lineWidth = w; };
  c.lineCap = 'round'; c.lineJoin = 'round';
  // fuselage nose shell
  c.save(); c.shadowColor = CY; c.shadowBlur = 16;
  line(0);
  c.beginPath(); c.moveTo(-330, 330); c.lineTo(-330, -40); c.bezierCurveTo(-330, -300, -150, -420, 0, -430); c.bezierCurveTo(150, -420, 330, -300, 330, -40); c.lineTo(330, 330); c.stroke();
  // windscreen
  line(0.2, 'rgba(120,200,255,0.6)', 3);
  c.beginPath(); c.moveTo(-250, -170); c.quadraticCurveTo(0, -330, 250, -170); c.stroke();
  // instrument panel (glare shield arc + 6 screens)
  line(0.3);
  c.beginPath(); c.moveTo(-270, -110); c.quadraticCurveTo(0, -230, 270, -110); c.lineTo(250, -70); c.quadraticCurveTo(0, -180, -250, -70); c.closePath(); c.stroke();
  c.restore();
  c.globalAlpha = A0 * clamp(d * 1.5 - 0.5);
  for (let i = 0; i < 6; i++) {
    const a = -0.62 + i * 0.25, r = 240, x = Math.sin(a) * r, y = -Math.cos(a) * r * 0.62 + 40;
    c.save(); c.translate(x, y); c.rotate(a * 0.7);
    c.fillStyle = 'rgba(51,224,255,0.16)'; c.fillRect(-26, -14, 52, 28); c.strokeStyle = 'rgba(51,224,255,0.5)'; c.lineWidth = 2; c.strokeRect(-26, -14, 52, 28);
    c.restore();
  }
  // centre pedestal
  line(0.45, 'rgba(51,224,255,0.6)', 3);
  c.beginPath(); c.roundRect(-46, -40, 92, 220, 14); c.stroke();
  // seats + control columns
  const seat = (x, alert, label, labAt) => {
    c.save(); c.translate(x, 70);
    const red = alert > 0;
    c.globalAlpha = A0 * clamp(d * 1.5 - 0.6);
    c.shadowColor = red ? RED : CY; c.shadowBlur = red ? 30 * alert : 12;
    c.strokeStyle = red ? `rgba(255,${Math.round(lerp(224, 46, alert))},${Math.round(lerp(255, 77, alert))},1)` : 'rgba(51,224,255,0.9)';
    c.lineWidth = 5;
    c.beginPath(); c.roundRect(-62, -40, 124, 140, 26); c.stroke();          // seat pan
    c.beginPath(); c.roundRect(-58, 104, 116, 46, 16); c.stroke();           // back
    c.beginPath(); c.roundRect(-82, -20, 16, 100, 8); c.roundRect(66, -20, 16, 100, 8); c.stroke();  // armrests
    if (red) { c.fillStyle = `rgba(255,46,77,${0.18 * alert})`; c.beginPath(); c.roundRect(-62, -40, 124, 190, 26); c.fill(); }
    c.restore();
  };
  seat(-170, st.capt || 0); seat(170, st.fo || 0);
  // control columns in front of each seat
  const yoke = (x, hot) => {
    c.save(); c.translate(x, -40); c.globalAlpha = A0 * clamp(d * 1.5 - 0.7);
    c.strokeStyle = hot > 0 ? RED : 'rgba(51,224,255,0.8)'; c.lineWidth = 6; c.shadowColor = hot > 0 ? RED : CY; c.shadowBlur = hot > 0 ? 34 * hot : 8;
    c.beginPath(); c.moveTo(-44, -6); c.quadraticCurveTo(-46, 16, -26, 16); c.lineTo(26, 16); c.quadraticCurveTo(46, 16, 44, -6); c.stroke();
    c.beginPath(); c.moveTo(0, 16); c.lineTo(0, 44); c.stroke();
    c.restore();
  };
  yoke(-170, 0); yoke(170, st.ctrl || 0);
  // bulkhead + door at the back
  c.globalAlpha = A0 * clamp(d * 1.5 - 0.8);
  c.strokeStyle = 'rgba(51,224,255,0.85)'; c.lineWidth = 6; c.shadowColor = CY; c.shadowBlur = 14;
  c.beginPath(); c.moveTo(-330, 330); c.lineTo(-70, 330); c.moveTo(70, 330); c.lineTo(330, 330); c.stroke();
  const open = st.door || 0, ang = -open * Math.PI * 0.5;   // hinge on the left, swings into the cockpit
  if (open > 0) {  // swing arc
    c.save(); c.setLineDash([8, 10]); c.lineWidth = 2; c.strokeStyle = 'rgba(43,255,154,0.6)'; c.shadowBlur = 0;
    c.beginPath(); c.arc(-70, 330, 140, ang, 0); c.stroke(); c.restore();
  }
  c.save(); c.translate(-70, 330); c.rotate(ang);
  c.strokeStyle = open > 0 ? GRN : st.lockCol || AMB; c.shadowColor = c.strokeStyle; c.lineWidth = 10;
  c.beginPath(); c.moveTo(0, 0); c.lineTo(140, 0); c.stroke();
  c.restore();
  c.restore();
}

// ---------------------------------------------------------------- scenes

MGKIT.scenes.fzHook = {
  cues: ['saudi', 'falls', 'three'],
  cam: (sc) => [
    { at: 0, dur: 4.6, lon: 39, roll: -2, ease: ease.inOutSine },
    { at: sc.T.falls - 0.1, dur: 1.9, dist: 1.1, roll: 14, lat: -2, ease: ease.in },
  ],
  fx(f, sc, t) {
    f.expo *= prog(t, 0, 0.6);
    const k = kick(t, sc.T.falls, 1.6);
    f.shake += 16 * k + 3 * prog(t, sc.T.falls, sc.T.falls + 0.4) * (1 - prog(t, sc.T.end - 0.5, sc.T.end));
    f.ca += 0.01 * k; f.zoom += 0.12 * k; f.zoomC = [0.5, 0.35];
    f.flash += 0.22 * kick(t, sc.T.falls, 0.5); f.flashCol = [1, 0.2, 0.25];
    const red = prog(t, sc.T.falls, sc.T.falls + 0.6);
    f.tint = [lerp(0.05, 0.4, red), lerp(0.16, 0.05, red), lerp(0.42, 0.1, red)];
    f.grid = 0.6;
  },
  sfx(sc, S) {
    S('riser', 0, { dur: 3.4, gain: -24 });
    S('sample', 0.3, { name: 'spaceEngineLow', gain: -22 });
    S('sample', sc.T.falls - 0.05, { name: 'error', gain: -16 });
    S('whooshDown', sc.T.falls, { dur: 1.6 });
    S('boom', sc.T.falls + 0.05);
    S('slap', sc.T.three);
  },
  review: (sc) => [2.5, sc.T.falls + 0.6, sc.T.three + 0.5],
  draw(c, sc, t) {
    const out = sc.T.end - 0.3, f0 = sc.T.falls;
    const alt = t < f0 ? 34000 : lerp(34000, 17000, ease.inOutSine(inv(f0, f0 + 1.9, t)));
    // altitude tape (right)
    const k = prog(t, 0.2, 0.9, ease.outQuint) * fadeOut(t, out);
    if (k > 0) {
      c.save(); c.globalAlpha *= k;
      const x = 820, y0 = 380, h = 860, cy = y0 + h / 2, ppf = 0.32;
      c.beginPath(); c.roundRect(x, y0, 150, h, 18); c.fillStyle = 'rgba(4,8,22,0.62)'; c.fill();
      c.strokeStyle = 'rgba(120,170,255,0.3)'; c.lineWidth = 2; c.stroke();
      c.save(); c.beginPath(); c.rect(x, y0, 150, h); c.clip();
      for (let a = Math.floor((alt - 1500) / 100) * 100; a < alt + 1500; a += 100) {
        const y = cy - (a - alt) * ppf;
        const big = a % 500 === 0;
        c.fillStyle = 'rgba(200,220,255,0.75)'; c.fillRect(x, y - 1.5, big ? 34 : 18, 3);
        if (big) tx(c, (a / 100).toFixed(0), x + 96, y, { size: 30, weight: 700, color: 'rgba(220,235,255,0.85)' });
      }
      c.restore();
      // readout box
      const red = prog(t, f0, f0 + 0.3);
      c.beginPath(); c.moveTo(x - 30, cy); c.lineTo(x, cy - 44); c.lineTo(x + 150, cy - 44); c.lineTo(x + 150, cy + 44); c.lineTo(x, cy + 44); c.closePath();
      c.fillStyle = '#03060f'; c.fill(); c.lineWidth = 4; c.strokeStyle = red > 0 ? RED : C.ink; c.stroke();
      tx(c, commas(alt), x + 68, cy + 2, { size: 38, face: 'Archivo Black', weight: 400, color: red > 0 ? '#ff8a9a' : C.ink });
      tx(c, 'ALT  FT', x + 75, y0 - 26, { size: 22, weight: 800, ls: 5, color: C.dim });
      // vertical speed needle
      const vs = t < f0 ? 0 : -1 * (1 - prog(t, f0 + 1.9, f0 + 2.4));
      c.fillStyle = vs < 0 ? RED : 'rgba(200,220,255,0.6)';
      c.fillRect(x - 46, cy, 10, vs * -260 * prog(t, f0, f0 + 0.4));
      c.restore();
    }
    // jet (centre-left), tilts nose-down as it falls
    const jk = prog(t, 0.3, 1.2, ease.outQuint) * fadeOut(t, out);
    if (jk > 0) {
      const fall = ease.in(inv(f0, f0 + 1.9, t));
      c.save(); c.globalAlpha *= jk;
      c.translate(400 + noise1(t * 0.6, 4) * 8, 720 + noise1(t * 0.5, 7) * 10 + fall * 160);
      c.rotate(-0.04 + fall * 0.55 + (t > f0 ? noise1(t * 6, 2) * 0.05 : 0));
      sideJet(c, 1.25, '#e8f0ff', t > f0 ? 'rgba(255,60,80,0.8)' : 'rgba(120,180,255,0.7)');
      c.restore();
      // speed streaks rushing up past the falling jet
      if (t > f0) {
        const sk = prog(t, f0, f0 + 0.5) * fadeOut(t, out);
        c.save(); c.globalAlpha *= sk; c.strokeStyle = 'rgba(220,235,255,0.5)'; c.lineCap = 'round';
        for (let i = 0; i < 26; i++) {
          const x = 60 + ((i * 397) % 700), sp = 1400 + (i % 5) * 300, len = 80 + (i % 4) * 60;
          const y = 1500 - ((t - f0) * sp + i * 173) % 1500;
          c.lineWidth = 1.5 + (i % 3); c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + len); c.stroke();
        }
        c.restore();
      }
    }
    // type
    const o2 = { out, color: C.ink };
    c.save(); c.globalAlpha *= 1 - 0.7 * prog(t, f0, f0 + 0.5);
    slotText(c, '34,000 FT', 90, 360, t, 0.25, { size: 104, align: 'left', lock: 0.9, glow: 'rgba(120,180,255,0.5)' });
    if (t > out) { /* slot text has no out: fade via mask */ }
    kick2(c, 'OVER THE SAUDI DESERT', 100, 450, t, sc.T.saudi - 0.1, AMB, 'left');
    c.restore();
    riseText(c, 'FALLS MORE THAN', 90, 1080, t, f0 + 0.15, { size: 64, align: 'left', ...o2 });
    riseText(c, '3 MILES', 90, 1190, t, sc.T.three - 0.05, { size: 150, align: 'left', out, color: RED, glow: 'rgba(255,46,77,0.7)' });
  },
};

MGKIT.scenes.fzTitle = {
  pre: 0.35,
  cam: (sc) => [{ at: sc.T.at - 0.08, dur: 0.22, lon: 50, lat: 26, dist: 6.5, cy: 1080, roll: 0, ease: ease.lin },
    { at: sc.T.at + 0.2, dur: 3.2, lon: 47, dist: 5.6, ease: ease.inOutSine }],
  fx(f, sc, t) { const k = kick(t, sc.T.at - 0.05, 0.8); f.zoom += 0.18 * k; f.ca += 0.01 * k; f.zoomC = [0.5, 0.42]; f.hiW = [0.6, 0.15, 0.6, 0]; },
  sfx(sc, S) { S('whoosh', sc.T.at - 0.45, { gain: -20 }); S('sample', sc.T.at + 0.2, { name: 'impactMetal_light', rate: 0.8, gain: -20 }); S('type', sc.T.at + 0.5, { dur: 0.8, gain: -26 }); },
  review: (sc) => [sc.T.at + 1.6],
  draw(c, sc, t) {
    const a = sc.T.at - 0.28, p = inv(a, a + 0.8, t);
    if (p > 0 && p < 1) barWipe(c, p, [RED, C.ink, AMB, '#060a18']);
    const at = sc.T.at + 0.15, out = sc.T.end - 0.3, k = prog(t, at, at + 0.5, ease.outQuint) * fadeOut(t, out);
    if (k <= 0) return;
    // flight strip
    const x = 80, y = 520, w = 920, h = 420;
    panelBox(c, x, y, w, h, k, { accent: AMB });
    c.save(); c.globalAlpha *= k;
    c.fillStyle = AMB; c.fillRect(x, y + 24, 10, h - 48);
    tx(c, 'FLIGHT', x + 60, y + 70, { size: 26, weight: 800, ls: 8, align: 'left', color: C.dim });
    slotText(c, 'FZ1073', x + 56, y + 150, t, at + 0.05, { size: 128, align: 'left', lock: at + 0.45, glow: 'rgba(255,179,31,0.45)', color: C.ink });
    // perforation
    c.setLineDash([6, 10]); c.strokeStyle = 'rgba(160,185,230,0.35)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x + 40, y + 236); c.lineTo(x + w - 40, y + 236); c.stroke(); c.setLineDash([]);
    // DXB -> TLV with a jet sliding across
    tx(c, 'DXB', x + 60, y + 320, { size: 84, face: 'Archivo Black', weight: 400, align: 'left', alpha: prog(t, at + 0.3, at + 0.6) });
    tx(c, 'TLV', x + w - 60, y + 320, { size: 84, face: 'Archivo Black', weight: 400, align: 'right', alpha: prog(t, at + 0.45, at + 0.75) });
    const jp = prog(t, at + 0.5, at + 2.2, ease.inOutSine);
    c.strokeStyle = 'rgba(255,179,31,0.5)'; c.lineWidth = 3; c.setLineDash([10, 12]); c.lineDashOffset = -t * 40;
    c.beginPath(); c.moveTo(x + 290, y + 320); c.lineTo(x + w - 290, y + 320); c.stroke(); c.setLineDash([]);
    c.save(); c.translate(lerp(x + 300, x + w - 300, jp), y + 320); ICON.plane(c, 0.62, AMB); c.restore();
    tx(c, 'DUBAI', x + 62, y + 382, { size: 24, weight: 700, ls: 5, align: 'left', color: C.dim, alpha: prog(t, at + 0.4, at + 0.7) });
    tx(c, 'TEL AVIV', x + w - 62, y + 382, { size: 24, weight: 700, ls: 5, align: 'right', color: C.dim, alpha: prog(t, at + 0.55, at + 0.85) });
    c.restore();
    pill(c, 'BOEING 737 MAX 8', x + 320 + 80, y + 70, t, at + 0.7, { bg: 'rgba(255,255,255,0.08)', color: C.ink, line: 'rgba(255,255,255,0.25)', size: 24 });
  },
};

MGKIT.scenes.fzRoute = {
  cues: ['leaves', 'dubai', 'tel', 'people', 'hours', 'border'],
  cam: (sc) => [
    { at: sc.T.at - 0.2, dur: 2.4, lon: 46.2, lat: 28.2, dist: 2.75, cy: 760, ease: ease.inOutSine },
    { at: sc.T.hours, dur: 2.2, lon: 40.5, lat: 29.2, dist: 2.1, cy: 760, ease: ease.inOutSine },
    { at: sc.T.border - 0.3, dur: 1.4, lon: 38.6, lat: 29.6, dist: 1.6, ease: ease.inOutSine },
  ],
  fx(f, sc, t) {
    const k = prog(t, sc.T.at, sc.T.at + 1.2);
    f.hiW = [k * (0.9 - 0.5 * prog(t, sc.T.hours, sc.T.hours + 1)), 0.22 * k, k * 0.9, 0];
    if (t > sc.T.border) f.pulse = { lon: INC[0], lat: INC[1], r: ((t - sc.T.border) * 0.05) % 0.07, w: 0.006, a: 0.8, col: [1, 0.25, 0.3] };
  },
  sfx(sc, S) {
    FZ.leaves = sc.T.leaves; FZ.hours = sc.T.hours + 0.8;
    S('whoosh', sc.T.at - 0.1, { gain: -22 });
    S('sample', sc.T.at + 0.3, { name: 'tick', gain: -18 });
    S('sample', sc.T.leaves, { name: 'spaceEngineLow', gain: -20 });
    S('sample', sc.T.dubai, { name: 'select', gain: -18 }); S('sample', sc.T.tel, { name: 'select', gain: -18, rate: 1.2 });
    S('type', sc.T.people - 0.3, { dur: 1.6, gain: -24 });
    S('sample', sc.T.people + 1.2, { name: 'confirmation', gain: -20 }); S('sample', sc.T.hours - 0.1, { name: 'tick', gain: -16 });
    S('sample', sc.T.border, { name: 'forceField', gain: -18 });
  },
  review: (sc) => [sc.T.people + 0.9, sc.T.border + 0.9],
  draw(c, sc, t) {
    const out = sc.T.end - 0.25, fa = fadeOut(t, out);
    kick2(c, 'WEDNESDAY  ·  30 SEPTEMBER 2026', W / 2, 300, t, sc.T.at + 0.05, AMB);
    const pts = ROUTE.map(([lo, la]) => gproj(lo, la));
    c.save(); c.globalAlpha *= fa;
    // planned route (dashed), then flown part (solid) behind the jet
    trace(c, pts, t, sc.T.leaves, sc.T.tel + 0.6, { color: 'rgba(255,179,31,0.55)', w: 3, dash: [10, 12], dashSpeed: 30 });
    const fly = INC_F * prog(t, sc.T.leaves + 0.4, sc.T.hours + 0.8, ease.inOutSine);
    const flown = pts.slice(0, Math.max(2, Math.ceil(fly * (pts.length - 1)) + 1));
    if (fly > 0) {
      const head = along(pts, fly);
      const seg = [...flown.slice(0, -1), head];
      trace(c, seg, t, 0, 0.001, { color: AMB, w: 6, glow: 'rgba(255,179,31,0.8)', glowR: 22 });
      c.save(); c.translate(head.x, head.y); c.rotate(head.a); c.shadowColor = AMB; c.shadowBlur = 24; ICON.plane(c, 0.42, '#fff4dc'); c.restore();
    }
    // airports
    const ap = (ll, code, name, at, dx) => {
      if (t < at) return;
      const p = gproj(ll[0], ll[1]), k = prog(t, at, at + 0.4, ease.outQuint);
      c.save(); c.globalAlpha *= k * p.vis;
      c.beginPath(); c.arc(p.x, p.y, 10, 0, TAU); c.fillStyle = C.ink; c.shadowColor = AMB; c.shadowBlur = 18; c.fill();
      c.beginPath(); c.arc(p.x, p.y, 10 + 30 * ((t - at) % 1.2) / 1.2, 0, TAU); c.strokeStyle = `rgba(255,179,31,${1 - ((t - at) % 1.2) / 1.2})`; c.lineWidth = 3; c.stroke();
      c.restore();
      tx(c, code, p.x + dx, p.y - 34, { size: 44, face: 'Archivo Black', weight: 400, align: dx > 0 ? 'left' : 'right', alpha: k * p.vis, stroke: 'rgba(2,4,12,0.8)', strokeW: 8 });
      tx(c, name, p.x + dx, p.y + 8, { size: 22, weight: 800, ls: 4, align: dx > 0 ? 'left' : 'right', color: AMB, alpha: k * p.vis, stroke: 'rgba(2,4,12,0.8)', strokeW: 6 });
    };
    ap(DXB, 'DXB', 'DUBAI', sc.T.dubai - 0.1, 26);
    ap(TLV, 'TLV', 'TEL AVIV', sc.T.tel - 0.1, -26);
    c.restore();
    // seat map + passenger count
    const smOut = sc.T.hours - 0.2;
    seatMap(c, 890, 1170, 0.68, t, { inAt: sc.T.people - 0.45, fillAt: sc.T.people - 0.3, fillDur: 1.5, outAt: smOut });
    if (t > sc.T.people - 0.45) {
      const k = prog(t, sc.T.people - 0.45, sc.T.people, ease.outQuint) * fadeOut(t, smOut);
      c.save(); c.globalAlpha *= k;
      countText(c, 0, 170, 110, 1110, t, sc.T.people - 0.3, sc.T.people + 1.2, (v) => Math.round(v) + '+', { size: 150, align: 'left', color: C.ink, glow: 'rgba(51,224,255,0.5)' });
      tx(c, 'PEOPLE ON BOARD', 116, 1210, { size: 30, weight: 800, ls: 6, align: 'left', color: CY });
      tx(c, 'seat map illustrative', 116, 1252, { size: 20, weight: 600, ls: 2, align: 'left', color: C.dim });
      c.restore();
    }
    // two hours in -> flight clock chip
    if (t > sc.T.hours - 0.1) {
      const k = prog(t, sc.T.hours - 0.1, sc.T.hours + 0.3, ease.outQuint) * fa;
      c.save(); c.globalAlpha *= k;
      c.beginPath(); c.roundRect(W / 2 - 230, 1220, 460, 96, 48); c.fillStyle = 'rgba(4,8,22,0.82)'; c.fill(); c.strokeStyle = AMB; c.lineWidth = 3; c.stroke();
      tx(c, 'IN FLIGHT', W / 2 - 160, 1268, { size: 24, weight: 800, ls: 5, color: C.dim });
      tx(c, hm(flightClock(t)), W / 2 + 90, 1270, { size: 56, face: 'Archivo Black', weight: 400, color: AMB });
      c.restore();
    }
    // border callout
    callout(c, INC[0], INC[1], t, sc.T.border - 0.05, 'JORDAN BORDER', '09:21 DUBAI TIME', { color: RED, dx: 70, dy: -220, size: 40, out: out });
    if (t > sc.T.border + 0.2) {
      const j = gproj(36.6, 31.0);
      tx(c, 'JORDAN', j.x, j.y, { size: 26, weight: 800, ls: 8, color: 'rgba(220,235,255,0.75)', alpha: prog(t, sc.T.border + 0.2, sc.T.border + 0.6) * fa * j.vis });
      const s = gproj(40.0, 27.6);
      tx(c, 'SAUDI ARABIA', s.x, s.y, { size: 26, weight: 800, ls: 8, color: 'rgba(255,215,140,0.75)', alpha: prog(t, sc.T.border + 0.3, sc.T.border + 0.7) * fa * s.vis });
    }
  },
};

MGKIT.scenes.fzCockpit = {
  cues: ['copilot', 'attacks', 'axe', 'controls'],
  cam: (sc) => [{ at: sc.T.at - 0.3, dur: 1.2, dim: 0.22, dist: 1.4, ease: ease.inOutSine }],
  fx(f, sc, t) {
    const k = kick(t, sc.T.attacks, 0.9);
    f.shake += 7 * k; f.ca += 0.008 * k; f.flash += 0.1 * k; f.flashCol = [1, 0.15, 0.2];
    const red = prog(t, sc.T.attacks, sc.T.attacks + 0.5);
    f.tint = [lerp(0.05, 0.3, red), lerp(0.16, 0.04, red), lerp(0.42, 0.1, red)];
    if (t > sc.T.controls) { f.shake += 1.2; f.zoom += 0.012; }
  },
  sfx(sc, S) {
    S('whoosh', sc.T.at - 0.3, { gain: -22 });
    S('type', sc.T.at + 0.1, { dur: 0.9, gain: -26 });
    S('sample', sc.T.copilot, { name: 'select', gain: -18 });
    S('sample', sc.T.attacks, { name: 'impactPunch_heavy', gain: -14 }); S('buzz', sc.T.attacks + 0.15, { gain: -22 });
    S('sample', sc.T.axe, { name: 'impactMetal_medium', gain: -18 });
    S('sample', sc.T.controls, { name: 'error', gain: -16 }); S('riser', sc.T.controls - 0.2, { dur: 1.2, gain: -22 });
  },
  review: (sc) => [sc.T.attacks + 0.4, sc.T.axe + 0.6, sc.T.controls + 0.5],
  draw(c, sc, t) {
    const out = sc.T.end - 0.3, fa = fadeOut(t, out), at = sc.T.at;
    pill(c, 'ACCORDING TO UAE PROSECUTORS', W / 2, 270, t, at - 0.05, { bg: 'rgba(255,255,255,0.08)', color: C.ink, line: 'rgba(255,255,255,0.3)', size: 26 });
    c.save(); c.globalAlpha *= fa;
    const blink = t > sc.T.attacks ? 0.6 + 0.4 * Math.sin(t * 14) : 0;
    cockpit(c, W / 2, 800, 1.18, t, {
      draw: prog(t, at, at + 1.1, ease.out),
      fo: prog(t, sc.T.attacks - 0.1, sc.T.attacks + 0.2) * (0.6 + 0.4 * blink),
      capt: prog(t, sc.T.attacks + 0.3, sc.T.attacks + 0.6) * 0.55,
      ctrl: prog(t, sc.T.controls, sc.T.controls + 0.3) * (0.6 + 0.4 * Math.sin(t * 16)),
    });
    // seat labels
    const lab = (s, x, a, col) => { if (t > a) tx(c, s, x, 1112, { size: 30, weight: 800, ls: 6, color: col, alpha: prog(t, a, a + 0.4) }); };
    lab('CAPTAIN', W / 2 - 200, at + 0.9, C.ink);
    lab('CO-PILOT', W / 2 + 200, sc.T.copilot - 0.1, t > sc.T.attacks ? RED : C.ink);
    // attack arrow co-pilot -> captain
    if (t > sc.T.attacks) {
      const p = prog(t, sc.T.attacks, sc.T.attacks + 0.35, ease.outQuint);
      c.save(); c.strokeStyle = RED; c.fillStyle = RED; c.lineWidth = 8; c.shadowColor = RED; c.shadowBlur = 24; c.lineCap = 'round';
      const x0 = W / 2 + 110, x1 = lerp(x0, W / 2 - 110, p), y = 860;
      c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke();
      c.beginPath(); c.moveTo(x1 - 4, y); c.lineTo(x1 + 30, y - 24); c.lineTo(x1 + 30, y + 24); c.closePath(); c.fill();
      c.restore();
    }
    c.restore();
    // crash axe callout card
    if (t > sc.T.axe - 0.2) {
      const k = prog(t, sc.T.axe - 0.2, sc.T.axe + 0.3, ease.outQuint) * fa;
      const x = 120, y = 1210;
      c.save(); c.globalAlpha *= k;
      c.beginPath(); c.roundRect(x, y, 840, 120, 22); c.fillStyle = 'rgba(30,4,10,0.85)'; c.fill(); c.strokeStyle = RED; c.lineWidth = 3; c.stroke();
      // axe glyph
      c.save(); c.translate(x + 80, y + 60); c.rotate(-0.6); c.strokeStyle = C.ink; c.lineWidth = 8; c.lineCap = 'round';
      c.beginPath(); c.moveTo(0, 40); c.lineTo(0, -38); c.stroke();
      c.fillStyle = RED; c.beginPath(); c.moveTo(-4, -40); c.lineTo(-32, -46); c.quadraticCurveTo(-40, -26, -32, -10); c.lineTo(-4, -18); c.fill();
      c.restore();
      tx(c, 'CRASH AXE', x + 150, y + 44, { size: 44, face: 'Archivo Black', weight: 400, align: 'left' });
      tx(c, 'AN EMERGENCY TOOL CARRIED IN EVERY COCKPIT', x + 152, y + 88, { size: 21, weight: 700, ls: 2, align: 'left', color: '#ff8a9a' });
      c.restore();
    }
    if (t > sc.T.controls) {
      const k = prog(t, sc.T.controls, sc.T.controls + 0.3, ease.outQuint) * fa;
      tx(c, 'TRIES TO TAKE THE CONTROLS', W / 2 + 200, 520, { size: 26, weight: 800, ls: 3, color: RED, alpha: k, stroke: 'rgba(2,4,12,0.85)', strokeW: 8 });
    }
  },
};

MGKIT.scenes.fzPlunge = {
  cues: ['from', 'seventeen', 'under'],
  fx(f, sc, t) {
    const d = FZ.chart;
    const falling = prog(t, d.drop, d.drop + 0.2) * (1 - prog(t, d.low, d.low + 0.4));
    f.shake += 5 * falling; f.ca += 0.005 * falling; f.zoom += 0.025 * falling; f.zoomC = [0.5, 0.45];
    f.tint = [0.32, 0.05, 0.1]; f.grid = 0.3;
  },
  sfx(sc, S) {
    FZ.chart = { a: sc.T.from, drop: sc.T.from + 1.15, low: sc.T.seventeen + 0.45, end: sc.T.under + 0.5 };
    S('whoosh', sc.T.at - 0.25, { gain: -22 });
    S('sample', FZ.chart.drop, { name: 'error', gain: -15 });
    S('whooshDown', FZ.chart.drop, { dur: 1.2, gain: -16 });
    S('sample', FZ.chart.drop + 0.1, { name: 'lowFrequency_explosion', gain: -18 });
    S('slap', sc.T.under);
  },
  review: (sc) => [FZ.chart.low + 0.1, sc.T.under + 0.6],
  draw(c, sc, t) {
    const out = sc.T.end - 0.3, fa = fadeOut(t, out), at = sc.T.at, d = FZ.chart;
    const x0 = 150, x1 = 990, y0 = 430, y1 = 1180;  // plot area
    const k = prog(t, at - 0.1, at + 0.5, ease.outQuint) * fa;
    panelBox(c, 60, 300, 960, 1060, k, { accent: RED });
    if (k <= 0) return;
    c.save(); c.globalAlpha *= k;
    kick2(c, 'ALTITUDE  ·  FLIGHT-TRACKING DATA', 110, 350, t, at, RED, 'left', 22);
    const X = (s) => lerp(x0, x1, s / 300), Y = (a) => lerp(y1, y0, a / 40000);
    // grid
    c.lineWidth = 1.5;
    for (let a = 0; a <= 40000; a += 10000) {
      c.strokeStyle = 'rgba(160,185,230,0.16)'; c.beginPath(); c.moveTo(x0, Y(a)); c.lineTo(x1, Y(a)); c.stroke();
      tx(c, a ? `${a / 1000}K` : '0', x0 - 18, Y(a), { size: 22, weight: 700, align: 'right', color: C.dim });
    }
    for (let s = 0; s <= 300; s += 60) {
      c.strokeStyle = 'rgba(160,185,230,0.10)'; c.beginPath(); c.moveTo(X(s), y0); c.lineTo(X(s), y1); c.stroke();
      tx(c, `05:${19 + s / 60}`, X(s), y1 + 34, { size: 22, weight: 700, color: C.dim });
    }
    tx(c, 'UTC', x1, y1 + 70, { size: 18, weight: 800, ls: 4, align: 'right', color: C.dim });
    // the curve up to "now"
    const now = chartS(t), pts = [];
    for (let s = 0; s <= now; s += 2) pts.push({ x: X(s), y: Y(profAlt(s)) });
    pts.push({ x: X(now), y: Y(profAlt(now)) });
    if (pts.length > 1) {
      // area under the drop
      const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(255,46,77,0.28)'); g.addColorStop(1, 'rgba(255,46,77,0)');
      c.beginPath(); c.moveTo(pts[0].x, y1); pts.forEach((p) => c.lineTo(p.x, p.y)); c.lineTo(pts[pts.length - 1].x, y1); c.closePath(); c.fillStyle = g; c.fill();
      c.lineWidth = 7; c.lineJoin = 'round'; c.strokeStyle = now > 118 ? RED : C.ink; c.shadowColor = c.strokeStyle; c.shadowBlur = 24;
      c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.stroke(); c.shadowBlur = 0;
      const h = pts[pts.length - 1];
      c.beginPath(); c.arc(h.x, h.y, 12, 0, TAU); c.fillStyle = C.ink; c.shadowColor = RED; c.shadowBlur = 30; c.fill(); c.shadowBlur = 0;
      // live readout next to the head
      const alt = profAlt(now), lx = Math.min(h.x + 24, x1 - 250);
      c.beginPath(); c.roundRect(lx, h.y - 92, 250, 64, 14); c.fillStyle = 'rgba(3,6,15,0.85)'; c.fill(); c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 2; c.stroke();
      tx(c, `${commas(Math.round(alt / 50) * 50)} FT`, lx + 125, h.y - 59, { size: 34, face: 'Archivo Black', weight: 400, color: C.ink });
    }
    // drop dimension: 34,000 -> 17,000
    if (t > d.low - 0.1) {
      const p = prog(t, d.low - 0.1, d.low + 0.4, ease.outQuint), xm = X(205);
      c.strokeStyle = RED; c.fillStyle = RED; c.lineWidth = 3;
      c.setLineDash([8, 8]);
      c.beginPath(); c.moveTo(X(118), Y(34000)); c.lineTo(xm + 30, Y(34000)); c.moveTo(X(160), Y(17000)); c.lineTo(xm + 30, Y(17000)); c.stroke(); c.setLineDash([]);
      const yA = Y(34000), yB = lerp(yA, Y(17000), p);
      c.lineWidth = 5; c.beginPath(); c.moveTo(xm, yA); c.lineTo(xm, yB); c.stroke();
      c.beginPath(); c.moveTo(xm, yB + 4); c.lineTo(xm - 14, yB - 20); c.lineTo(xm + 14, yB - 20); c.closePath(); c.fill();
      tx(c, '–17,000 FT', xm + 30, (yA + Y(17000)) / 2, { size: 50, face: 'Archivo Black', weight: 400, align: 'left', color: RED, alpha: p, glow: 'rgba(255,46,77,0.6)' });
    }
    // under two minutes bracket
    if (t > sc.T.under - 0.1) {
      const p = prog(t, sc.T.under - 0.1, sc.T.under + 0.3, ease.outQuint), ya = y1 - 40;
      c.strokeStyle = AMB; c.lineWidth = 4;
      c.beginPath(); c.moveTo(X(118), ya - 14); c.lineTo(X(118), ya); c.lineTo(lerp(X(118), X(200), p), ya); if (p > 0.95) c.lineTo(X(200), ya - 14); c.stroke();
      tx(c, 'UNDER 2 MIN', X(159), ya - 40, { size: 32, weight: 800, ls: 3, color: AMB, alpha: p, stroke: 'rgba(3,6,15,0.9)', strokeW: 8 });
    }
    tx(c, 'Reported Flightradar24 ADS-B data, approximate', W / 2, 1320, { size: 20, weight: 600, ls: 1, color: C.dim });
    c.restore();
  },
};

MGKIT.scenes.fzSquawk = {
  cues: ['transponder', 'code', 'hijack'],
  fx(f, sc, t) {
    const k = kick(t, sc.T.code, 0.8);
    f.flash += 0.14 * k; f.flashCol = [1, 0.1, 0.2]; f.shake += 5 * kick(t, sc.T.hijack, 0.6); f.ca += 0.01 * kick(t, sc.T.hijack, 0.6);
    f.tint = [0.28, 0.04, 0.1];
  },
  sfx(sc, S) {
    S('whoosh', sc.T.at - 0.25, { gain: -22 });
    S('sample', sc.T.transponder + 0.3, { name: 'switch', gain: -16 });
    S('sample', sc.T.transponder + 0.45, { name: 'select', gain: -18 }); S('sample', sc.T.transponder + 1.5, { name: 'computerNoise', gain: -24 });
    for (let i = 0; i < 4; i++) S('sample', sc.T.code - 0.6 + i * 0.12, { name: 'click', gain: -18 });
    S('buzz', sc.T.code + 0.05, { gain: -18 });
    S('stamp', sc.T.hijack);
  },
  review: (sc) => [sc.T.transponder + 0.8, sc.T.hijack + 0.6],
  draw(c, sc, t) {
    const out = sc.T.end - 0.3, fa = fadeOut(t, out), at = sc.T.at;
    const k = prog(t, at - 0.1, at + 0.5, ease.outQuint) * fa;
    if (k <= 0) return;
    c.save(); c.globalAlpha *= k;
    kick2(c, 'TRANSPONDER  ·  SQUAWK CODE', W / 2, 380, t, at, CY);
    // control head bezel
    const x = 110, y = 470, w = 860, h = 360;
    c.beginPath(); c.roundRect(x, y, w, h, 30); const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#1b2236'); g.addColorStop(1, '#0a0e1a'); c.fillStyle = g; c.fill();
    c.strokeStyle = 'rgba(200,215,255,0.25)'; c.lineWidth = 3; c.stroke();
    for (const sx of [x + 30, x + w - 30]) for (const sy of [y + 30, y + h - 30]) { c.beginPath(); c.arc(sx, sy, 7, 0, TAU); c.fillStyle = '#2a3350'; c.fill(); }
    tx(c, 'ATC', x + 60, y + 60, { size: 24, weight: 800, ls: 6, align: 'left', color: C.dim });
    tx(c, 'XPDR 1', x + w - 60, y + 60, { size: 24, weight: 800, ls: 6, align: 'right', color: C.dim });
    // display window
    c.beginPath(); c.roundRect(x + 80, y + 100, w - 160, 200, 16); c.fillStyle = '#050608'; c.fill();
    // '----' -> 7700 (emergency) -> the second digit clicks 7, 6, 5 -> 7500 (hijack)
    const roll = sc.T.code - 0.6;
    const digits = t < sc.T.transponder + 0.3 ? '----' : t < roll ? '7700' : t < sc.T.code ? `7${[7, 6, 5][Math.min(2, Math.floor((t - roll) / 0.2))]}00` : '7500';
    const hot = t >= sc.T.code, em = digits === '7700';
    const blinkOn = !hot || Math.sin((t - sc.T.code) * 12) > -0.3;
    const on = hot ? (blinkOn ? '#ff3355' : 'rgba(255,51,85,0.35)') : em ? AMB : 'rgba(120,255,180,0.9)';
    [...digits].forEach((ch, i) => segDigit(c, ch, x + 150 + i * 160, y + 130, 100, 140, on, 'rgba(255,255,255,0.04)'));
    c.restore();
    // legend
    const row = (code2, label, yy, a, col) => {
      if (t < a) return;
      const p = prog(t, a, a + 0.35, ease.outQuint) * fa;
      c.save(); c.globalAlpha *= p;
      c.beginPath(); c.roundRect(150, yy - 40, 780, 80, 18); c.fillStyle = 'rgba(4,8,22,0.8)'; c.fill(); c.strokeStyle = col; c.lineWidth = 2.5; c.stroke();
      tx(c, code2, 200, yy + 2, { size: 46, face: 'Archivo Black', weight: 400, align: 'left', color: col });
      tx(c, label, 360, yy + 2, { size: 26, weight: 800, ls: 3, align: 'left', color: C.ink });
      c.restore();
    };
    row('7700', 'GENERAL EMERGENCY', 940, sc.T.transponder + 0.4, AMB);
    row('7500', 'UNLAWFUL INTERFERENCE', 1050, sc.T.code, RED);
    // HIJACK stamp
    if (t > sc.T.hijack - 0.05) {
      const p = pop(t, sc.T.hijack - 0.05, 0.3), al = fa;
      c.save(); c.translate(W / 2, 1210); c.rotate(-0.06); c.scale(lerp(1.8, 1, Math.min(1, p)), lerp(1.8, 1, Math.min(1, p))); c.globalAlpha *= Math.min(1, p * 2) * al;
      c.strokeStyle = RED; c.lineWidth = 8; c.shadowColor = RED; c.shadowBlur = 30;
      c.beginPath(); c.roundRect(-250, -70, 500, 140, 16); c.stroke();
      tx(c, 'HIJACK', 0, 6, { size: 104, face: 'Archivo Black', weight: 400, color: RED, glow: 'rgba(255,46,77,0.8)' });
      c.restore();
    }
  },
};

MGKIT.scenes.fzDoor = {
  cues: ['unlock', 'rush', 'pin', 'down'],
  cam: (sc) => [{ at: sc.T.at - 0.3, dur: 1.0, dim: 0.2, ease: ease.inOutSine }],
  fx(f, sc, t) {
    const open = prog(t, sc.T.unlock + 0.4, sc.T.unlock + 1.2);
    f.tint = [lerp(0.3, 0.04, open), lerp(0.04, 0.2, open), lerp(0.1, 0.25, open)];
    f.flash += 0.08 * kick(t, sc.T.unlock + 0.4, 0.6); f.flashCol = [0.3, 1, 0.6];
    f.shake += 4 * kick(t, sc.T.pin, 0.6);
  },
  sfx(sc, S) {
    S('whoosh', sc.T.at - 0.3, { gain: -22 });
    S('sample', sc.T.unlock + 0.05, { name: 'switch', gain: -14 });
    S('sample', sc.T.unlock + 0.4, { name: 'doorOpen', gain: -14 });
    for (let i = 0; i < 6; i++) S('sample', sc.T.rush - 0.2 + i * 0.16, { name: 'footstep_carpet', gain: -16, v: i });
    S('sample', sc.T.pin, { name: 'impactSoft_heavy', gain: -12 }); S('sample', sc.T.pin + 0.15, { name: 'impactPunch_medium', gain: -16 });
    S('sample', sc.T.down, { name: 'confirmation', gain: -18 });
  },
  review: (sc) => [sc.T.unlock + 1.0, sc.T.rush + 0.5, sc.T.down + 0.4],
  draw(c, sc, t) {
    const out = sc.T.end - 0.3, fa = fadeOut(t, out), at = sc.T.at;
    const zoomIn = prog(t, at, at + 1.6, ease.inOutSine);
    const s = lerp(1.18, 1.3, zoomIn), cy = lerp(800, 690, zoomIn);
    c.save(); c.globalAlpha *= fa * prog(t, at - 0.2, at + 0.3);
    const lockOpen = prog(t, sc.T.unlock, sc.T.unlock + 0.35, ease.outQuint), open = prog(t, sc.T.unlock + 0.4, sc.T.unlock + 1.2, ease.outQuint);
    cockpit(c, W / 2, cy, s, t, { draw: 1, capt: 0.35 * (1 - open), fo: Math.max(0.6 * (1 - prog(t, sc.T.down, sc.T.down + 0.6)), 0), door: open, lockCol: lockOpen > 0.5 ? GRN : AMB });
    // the people: dots stream from the cabin through the door and converge on the co-pilot's seat
    const P = (dx, dy) => ({ x: W / 2 + dx * s, y: cy + dy * s });
    const seatFO = P(170, 90), doorway = P(0, 330);
    for (let i = 0; i < 7; i++) {
      const a = sc.T.rush - 0.3 + i * 0.13;
      if (t < a) continue;
      const p1 = prog(t, a, a + 0.7, ease.inOutSine), p2 = prog(t, sc.T.pin - 0.2 + i * 0.04, sc.T.pin + 0.4 + i * 0.04, ease.outQuint);
      const start = P(-60 + (i % 3) * 60, 560 + i * 18);
      const ring = { x: seatFO.x + Math.cos(i * 0.9) * 85, y: seatFO.y + Math.sin(i * 0.9) * 85 };
      let x = lerp(start.x, doorway.x + ((i % 3) - 1) * 30, p1), y = lerp(start.y, doorway.y, p1);
      x = lerp(x, ring.x, p2); y = lerp(y, ring.y, p2);
      c.save(); c.beginPath(); c.arc(x, y, 16, 0, TAU); c.fillStyle = GRN; c.shadowColor = GRN; c.shadowBlur = 24; c.fill();
      c.beginPath(); c.arc(x, y - 24, 9, 0, TAU); c.fill(); c.restore();
    }
    // lock icon over the door, opening on "unlock"
    if (t < sc.T.unlock + 1.4) {
      const lk = (1 - prog(t, sc.T.unlock + 0.9, sc.T.unlock + 1.4));
      c.save(); c.globalAlpha *= lk; c.translate(doorway.x, doorway.y + 110); c.shadowColor = lockOpen > 0.5 ? GRN : AMB; c.shadowBlur = 30;
      lockIcon(c, 0.9, lockOpen > 0.5 ? GRN : AMB, lockOpen); c.restore();
    }
    c.restore();
    // captions-in-graphics
    const lab = (str, x, y, a, col, size = 30) => { if (t > a) tx(c, str, x, y, { size, weight: 800, ls: 5, color: col, alpha: prog(t, a, a + 0.35) * fa, stroke: 'rgba(2,4,12,0.85)', strokeW: 8 }); };
    lab('CAPTAIN · WOUNDED', W / 2 - 210, 300, at + 0.2, '#ffb3be', 26);
    lab('COCKPIT DOOR UNLOCKED', W / 2, 1345, sc.T.unlock + 0.2, GRN);
    if (t > sc.T.down) {
      const p = pop(t, sc.T.down, 0.3);
      c.save(); c.globalAlpha *= fa; c.translate(W / 2 + 200, 330); c.scale(Math.min(1, p), Math.min(1, p));
      c.beginPath(); c.roundRect(-150, -38, 300, 76, 38); c.fillStyle = GRN; c.shadowColor = GRN; c.shadowBlur = 26; c.fill();
      tx(c, 'RESTRAINED', 0, 2, { size: 32, weight: 800, ls: 4, color: '#03130b' });
      c.restore();
    }
  },
};

MGKIT.scenes.fzLand = {
  cues: ['take', 'land', 'tabuk', 'everyone'],
  cam: (sc) => [
    { at: sc.T.at - 0.4, dur: 2.0, lon: 37.25, lat: 29.0, dist: 1.2, cy: 760, dim: 1, roll: 0, ease: ease.inOutSine },
    { at: sc.T.everyone - 0.3, dur: 1.4, dim: 0.25, dist: 1.5, ease: ease.inOutSine },
  ],
  fx(f, sc, t) {
    f.hiW = [0, 0.18, 0, 0]; f.tint = [0.04, 0.2, 0.3];
    if (t > sc.T.tabuk) f.pulse = { lon: TBK[0], lat: TBK[1], r: ((t - sc.T.tabuk) * 0.012) % 0.02, w: 0.0016, a: 1 - prog(t, sc.T.everyone, sc.T.everyone + 0.6), col: [0.2, 1, 0.6] };
    f.flash += 0.12 * kick(t, sc.T.everyone, 0.8); f.flashCol = [0.4, 1, 0.7];
  },
  sfx(sc, S) {
    FZ.descend = sc.T.at; FZ.touch = sc.T.tabuk;
    S('whoosh', sc.T.at - 0.35, { gain: -20 });
    S('sample', sc.T.at + 0.1, { name: 'select', gain: -18 }); S('sample', sc.T.at + 0.35, { name: 'select', gain: -18, rate: 1.2 });
    S('sample', sc.T.take, { name: 'toggle', gain: -16 });
    S('sample', sc.T.land - 0.2, { name: 'spaceEngineLow', gain: -20 });
    S('sample', sc.T.tabuk, { name: 'confirmation', gain: -16 });
    S('riser', sc.T.everyone - 1.0, { dur: 1.0, gain: -22 }); S('boom', sc.T.everyone, { gain: -16 });
  },
  review: (sc) => [sc.T.take + 0.4, sc.T.tabuk + 0.6, sc.T.everyone + 1.0],
  draw(c, sc, t) {
    const out = sc.T.end - 0.3, fa = fadeOut(t, out), at = sc.T.at, mapOut = sc.T.everyone - 0.2, fm = fadeOut(t, mapOut);
    // map layer
    c.save(); c.globalAlpha *= fm;
    const rpts = ROUTE.map(([lo, la]) => gproj(lo, la));
    const iF = INC_F;
    // flown route up to the incident
    c.lineCap = 'round'; c.strokeStyle = 'rgba(255,179,31,0.7)'; c.lineWidth = 5; c.beginPath();
    rpts.forEach((p, i) => { if (i / (rpts.length - 1) <= iF) (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); }); c.stroke();
    // planned remainder to Tel Aviv, fading
    const rest = rpts.filter((p, i) => i / (rpts.length - 1) >= iF);
    c.setLineDash([10, 12]); c.strokeStyle = 'rgba(255,179,31,0.25)'; c.lineWidth = 3; c.beginPath();
    rest.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.stroke(); c.setLineDash([]);
    // diversion
    const dpts = DIVERT.map(([lo, la]) => gproj(lo, la));
    const fp = prog(t, sc.T.land - 0.6, sc.T.tabuk, ease.inOutSine);
    trace(c, dpts, t, sc.T.take, sc.T.take + 1.2, { color: 'rgba(43,255,154,0.35)', w: 3, dash: [8, 10], dashSpeed: 30 });
    if (fp > 0) trace(c, dpts.slice(0, Math.max(2, Math.ceil(fp * (dpts.length - 1)) + 1)), t, 0, 0.001, { color: GRN, w: 6, glow: 'rgba(43,255,154,0.8)', glowR: 20 });
    const head = fp > 0 ? along(dpts, fp) : { ...gproj(INC[0], INC[1]), a: along(rpts, iF).a };
    c.save(); c.translate(head.x, head.y); c.rotate(head.a); c.shadowColor = fp > 0 ? GRN : AMB; c.shadowBlur = 24;
    const sc2 = lerp(0.6, 0.42, prog(t, sc.T.tabuk - 0.4, sc.T.tabuk));
    ICON.plane(c, sc2, '#ffffff'); c.restore();
    c.restore();
    callout(c, TBK[0], TBK[1], t, sc.T.tabuk - 0.05, 'TABUK', 'SAUDI ARABIA · SAFE LANDING', { color: GRN, dx: -150, dy: 160, size: 54, out: mapOut });
    // two off-duty pilots badge
    const bk = prog(t, at, at + 0.5, ease.outQuint) * fm;
    if (bk > 0) {
      c.save(); c.globalAlpha *= bk;
      c.beginPath(); c.roundRect(110, 250, 860, 150, 28); c.fillStyle = 'rgba(4,8,22,0.82)'; c.fill(); c.strokeStyle = 'rgba(43,255,154,0.5)'; c.lineWidth = 2.5; c.stroke();
      for (let i = 0; i < 2; i++) { c.save(); c.translate(190 + i * 110, 330 + (1 - prog(t, at + i * 0.12, at + 0.4 + i * 0.12, ease.back)) * 40); c.shadowColor = GRN; c.shadowBlur = 18; capIcon(c, 0.85, i ? '#d8ffe9' : C.ink); c.restore(); }
      tx(c, 'TWO OFF-DUTY', 420, 300, { size: 40, face: 'Archivo Black', weight: 400, align: 'left' });
      tx(c, 'FLYDUBAI PILOTS ON BOARD', 422, 352, { size: 26, weight: 800, ls: 3, align: 'left', color: GRN });
      c.restore();
    }
    if (t > sc.T.take) tx(c, 'TAKE THE CONTROLS', W / 2, 450, { size: 30, weight: 800, ls: 5, color: C.ink, alpha: prog(t, sc.T.take, sc.T.take + 0.35) * fm, stroke: 'rgba(2,4,12,0.85)', strokeW: 8 });
    // everyone survives: the seat map returns and turns green
    const e = sc.T.everyone;
    seatMap(c, W / 2, 800, 1.18, t, { inAt: e - 0.35, fillAt: e - 0.5, fillDur: 0.01, greenAt: e - 0.05, outAt: out });
    if (t > e) {
      riseText(c, 'EVERYONE', W / 2, 1210, t, e + 0.2, { size: 120, out, color: GRN, glow: 'rgba(43,255,154,0.6)' });
      riseText(c, 'SURVIVED', W / 2, 1330, t, e + 0.35, { size: 84, out, color: C.ink });
      tx(c, 'the captain was badly hurt and is now stable', W / 2, 330, { size: 24, weight: 600, ls: 1, color: C.dim, alpha: prog(t, e + 0.6, e + 1.0) * fa });
    }
  },
};

MGKIT.scenes.fzProbe = {
  cues: ['six', 'oman', 'banned', 'extremist'],
  cam: (sc) => [
    { at: sc.T.at - 0.3, dur: 2.2, lon: 49, lat: 25, dist: 3.4, cy: 620, dim: 0.85, ease: ease.inOutSine },
    { at: sc.T.oman - 0.3, dur: 1.6, lon: 56, lat: 22, dist: 2.3, cy: 560, dim: 1, ease: ease.inOutSine },
  ],
  fx(f, sc, t) {
    const on = prog(t, sc.T.at, sc.T.at + 1);
    const om = prog(t, sc.T.oman - 0.1, sc.T.oman + 0.4);
    f.hiW = [0.8 * on * (1 - 0.7 * om), 0.5 * on * (1 - 0.7 * om), 0.8 * on * (1 - 0.7 * om), Math.max(0.6 * on, om)];
    f.tint = [0.06, 0.12, 0.35];
    if (t > sc.T.oman) f.pulse = { lon: 57.5, lat: 21.5, r: ((t - sc.T.oman) * 0.05) % 0.09, w: 0.008, a: 0.8, col: [1, 0.15, 0.25] };
  },
  sfx(sc, S) {
    S('whoosh', sc.T.at - 0.3, { gain: -22 });
    for (let i = 0; i < 6; i++) S('sample', sc.T.six + i * 0.17, { name: 'tick', gain: -16, rate: 1 + i * 0.05 });
    S('sample', sc.T.oman, { name: 'forceField', gain: -16 });
    S('stamp', sc.T.banned + 0.1);
    S('slap', sc.T.extremist);
  },
  review: (sc) => [sc.T.six + 1.4, sc.T.banned + 0.8, sc.T.extremist + 0.6],
  draw(c, sc, t) {
    const out = sc.T.end - 0.3, fa = fadeOut(t, out), at = sc.T.at;
    kick2(c, 'INVESTIGATION', W / 2, 290, t, at, CY);
    // six country cards
    const names = ['UAE', 'SAUDI ARABIA', 'ISRAEL', 'OMAN', 'UNITED STATES', 'AUSTRALIA'];
    const om = prog(t, sc.T.oman - 0.1, sc.T.oman + 0.4);
    if (t > sc.T.six - 0.2) {
      riseText(c, '6 COUNTRIES', W / 2, 1000, t, sc.T.six - 0.1, { size: 96, out: sc.T.oman - 0.2, color: C.ink });
      names.forEach((n, i) => {
        const a = sc.T.six + i * 0.17, k = prog(t, a, a + 0.35, ease.outQuint);
        const col = i % 2, row = Math.floor(i / 2), x = 120 + col * 430, y = 1080 + row * 104;
        const isOman = n === 'OMAN';
        const dimK = (isOman ? 1 : 1 - 0.75 * om) * (1 - prog(t, sc.T.banned - 0.3, sc.T.banned + 0.1));
        c.save(); c.globalAlpha *= k * fa * dimK; c.translate(0, (1 - k) * 30);
        c.beginPath(); c.roundRect(x, y, 410, 84, 18); c.fillStyle = isOman && om > 0 ? `rgba(60,6,16,${0.6 + 0.3 * om})` : 'rgba(4,8,22,0.8)'; c.fill();
        c.strokeStyle = isOman && om > 0 ? RED : 'rgba(51,224,255,0.4)'; c.lineWidth = isOman ? 2 + 2 * om : 2; c.stroke();
        c.beginPath(); c.arc(x + 42, y + 42, 9, 0, TAU); c.fillStyle = isOman && om > 0 ? RED : CY; c.shadowColor = c.fillStyle; c.shadowBlur = 16; c.fill(); c.shadowBlur = 0;
        tx(c, n, x + 70, y + 44, { size: 30, weight: 800, ls: 3, align: 'left' });
        c.restore();
      });
    }
    // Oman's reported ban
    callout(c, 57.0, 21.0, t, sc.T.oman - 0.05, 'OMAN', 'EX-OMAN AIR', { color: RED, dx: -150, dy: -150, size: 50, out });
    if (t > sc.T.banned - 0.05) {
      const p = pop(t, sc.T.banned + 0.05, 0.3);
      c.save(); c.globalAlpha *= fa; c.translate(W / 2, 1000); c.rotate(-0.05); const s = lerp(1.7, 1, Math.min(1, p)); c.scale(s, s); c.globalAlpha *= Math.min(1, p * 2);
      c.strokeStyle = RED; c.lineWidth = 7; c.shadowColor = RED; c.shadowBlur = 26;
      c.beginPath(); c.roundRect(-380, -62, 760, 124, 14); c.stroke();
      tx(c, 'BANNED FROM FLYING', 0, 4, { size: 66, face: 'Archivo Black', weight: 400, color: RED, glow: 'rgba(255,46,77,0.7)' });
      c.restore();
    }
    if (t > sc.T.extremist - 0.1) {
      riseText(c, 'OVER EXTREMIST VIEWS', W / 2, 1140, t, sc.T.extremist - 0.1, { size: 54, out, color: C.ink });
      tx(c, 'as reported by The Wall Street Journal', W / 2, 1220, { size: 24, weight: 600, ls: 1, color: C.dim, alpha: prog(t, sc.T.extremist + 0.2, sc.T.extremist + 0.6) * fa });
    }
  },
};

MGKIT.scenes.fzOutro = {
  cam: (sc) => [{ at: sc.T.at - 0.3, dur: 2.5, dim: 0.15, dist: 3.0, ease: ease.inOutSine }],
  fx(f, sc, t) { f.tint = [0.2, 0.05, 0.1]; f.zoom += 0.05 * kick(t, END_HIT, 1.0); },
  sfx(sc, S) { S('whoosh', sc.T.at - 0.3, { gain: -22 }); S('sample', sc.T.at + 0.3, { name: 'doorClose', gain: -14 }); },
  review: (sc) => [sc.T.at + 1.0, END_HIT + 0.6],
  draw(c, sc, t) {
    const at = sc.T.at, k = prog(t, at - 0.1, at + 0.6, ease.outQuint), push = lerp(1, 1.08, prog(t, at, END_HIT + 2, ease.lin));
    if (k <= 0) return;
    c.save(); c.globalAlpha *= k; c.translate(W / 2, 760); c.scale(push, push);
    // the cockpit door, front view
    const w = 420, h = 720;
    c.beginPath(); c.roundRect(-w / 2 - 30, -h / 2 - 30, w + 60, h + 60, 20); c.strokeStyle = 'rgba(120,170,255,0.25)'; c.lineWidth = 4; c.stroke();
    const g = c.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, '#1c2438'); g.addColorStop(1, '#0b0f1c');
    c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 12); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(200,215,255,0.45)'; c.lineWidth = 3; c.stroke();
    c.beginPath(); c.roundRect(-70, -h / 2 + 90, 140, 90, 10); c.fillStyle = '#05070c'; c.fill(); c.strokeStyle = 'rgba(200,215,255,0.35)'; c.stroke();  // viewer
    c.fillStyle = 'rgba(200,215,255,0.5)'; c.fillRect(w / 2 - 70, -10, 40, 90);                                                                 // handle
    // keypad
    for (let r = 0; r < 4; r++) for (let q = 0; q < 3; q++) { c.beginPath(); c.roundRect(-150 + q * 34, 40 + r * 34, 26, 26, 5); c.fillStyle = 'rgba(120,170,255,0.25)'; c.fill(); }
    // lock light pulsing red
    const pulse = 0.5 + 0.5 * Math.sin(t * 4);
    c.beginPath(); c.arc(w / 2 - 50, -60, 12, 0, TAU); c.fillStyle = `rgba(255,46,77,${0.5 + 0.5 * pulse})`; c.shadowColor = RED; c.shadowBlur = 30 * pulse; c.fill();
    c.restore();
    kick2(c, 'FLIGHT FZ1073  ·  INVESTIGATION ONGOING', W / 2, 260, t, at + 0.2, AMB, 'center', 24);
  },
};

// ---------------------------------------------------------------- persistent flight HUD

MGKIT.hud = (c, t) => {
  const s0 = FZ.leaves ? MG.scenes.find((s) => s.type === 'fzRoute')?.T.at ?? 0 : 0;
  const outAt = MG.scenes.find((s) => s.type === 'fzOutro')?.T.at ?? END_HIT;
  const k = prog(t, s0, s0 + 0.6, ease.outQuint) * (1 - prog(t, outAt - 0.3, outAt + 0.2));
  if (k <= 0) return;
  c.save(); c.globalAlpha *= k;
  const y = 160;
  tx(c, 'FZ1073', 90, y, { size: 30, face: 'Archivo Black', weight: 400, align: 'left', color: AMB });
  tx(c, 'DXB → TLV', 236, y + 1, { size: 24, weight: 800, ls: 4, align: 'left', color: C.ink });
  tx(c, '30 SEP 2026', 990, y + 1, { size: 24, weight: 800, ls: 4, align: 'right', color: C.dim });
  c.fillStyle = 'rgba(255,255,255,0.14)'; c.fillRect(90, y + 30, 900, 2);
  const alt = flightAlt(t), clk = flightClock(t);
  const landed = FZ.touch && t >= FZ.touch;
  const falling = FZ.chart && t > FZ.chart.drop && t < FZ.chart.low + 0.3;
  tx(c, landed ? 'ON GROUND · TABUK' : `ALT ${commas(Math.round(alt / 100) * 100)} FT`, 90, y + 62, { size: 22, weight: 800, ls: 4, align: 'left', color: falling ? RED : 'rgba(160,185,230,0.85)' });
  tx(c, `FLIGHT TIME ${hm(clk)}`, 990, y + 62, { size: 22, weight: 800, ls: 4, align: 'right', color: 'rgba(160,185,230,0.85)' });
  c.restore();
};
