// "The Jupiter Heist" - one continuous evidence board, camera travels between exhibits.
'use strict';

const SCN = {};

// word-timed cues (seconds, video time)
const CUE = {
  hacker: 0.25, tried: 0.65, to: 0.81, steal: 0.89, billion: 1.27, from: 2.05, a: 2.21, central: 2.29, bank: 2.61,
  two: 3.01, tiny: 3.31, mistakes: 3.69, stopped: 4.05,
  folder: 4.6, feb: 4.93, y2016: 5.36,
  malware: 6.38, jams: 6.8, bangladesh: 7.66, logs: 8.98,
  weekend: 10.58, n35: 11.22, fed: 12.64, m951: 13.58,
  five: 16.07, m81: 16.93, vanishes: 17.67, casinos: 18.61,
  mistake1: 19.77, headed: 21.21, jupiter: 22.03, jupiter2: 23.15, sanctioned: 24.82, held: 26.4,
  mistake2: 27.34, transfer: 28.26, shalika: 28.88, fandation: 30.32, flagged: 31.64, m20: 32.34, reversed: 32.94,
  nearly: 33.78, m900: 34.16, saved: 35.87, street: 36.31, typo: 37.27, closed: 37.62,
};

const POS = {
  folder: [700, 640], bank: [770, 1150], printer: [1620, 1080],
  slips: [720, 1990], count: [470, 1700], fed: [1650, 1890], m951: [1180, 2330],
  chips: [720, 2860], gone: [1060, 3170], sticky1: [1330, 2640], sign: [1700, 2930],
  tanker: [1720, 3500], bundle: [1170, 3420], sticky2: [1330, 3720], slip2: [900, 4000],
};

const CAM = [
  [0, { x: 1150, y: 2250, z: 0.36 }],
  [4.45, { x: 1230, y: 2330, z: 0.6 }, ease.inOutSine],
  [4.95, { x: 720, y: 780, z: 1.05 }, ease.inOut],
  [6.2, { x: 740, y: 800, z: 1.08 }, ease.lin],
  [6.6, { x: 1240, y: 1040, z: 0.74 }, ease.inOut],
  [10.1, { x: 1245, y: 1060, z: 0.77 }, ease.lin],
  [10.5, { x: 1180, y: 1960, z: 0.92 }, ease.inOut],
  [13.35, { x: 1180, y: 1990, z: 0.94 }, ease.lin],
  [13.7, { x: 1180, y: 2140, z: 0.9 }, ease.inOut],
  [15.7, { x: 1180, y: 2150, z: 0.92 }, ease.lin],
  [16.0, { x: 860, y: 2020, z: 1.18 }, ease.inOut],
  [16.85, { x: 860, y: 2020, z: 1.2 }, ease.lin],
  [17.2, { x: 860, y: 2930, z: 1.0 }, ease.inOut],
  [19.35, { x: 880, y: 2930, z: 1.02 }, ease.lin],
  [19.7, { x: 1300, y: 2780, z: 1.05 }, ease.inOut],
  [20.9, { x: 1330, y: 2790, z: 1.06 }, ease.lin],
  [21.4, { x: 1560, y: 2990, z: 1.0 }, ease.inOut],
  [23.0, { x: 1580, y: 3000, z: 1.02 }, ease.lin],
  [23.45, { x: 1540, y: 3440, z: 0.86 }, ease.inOut],
  [27.1, { x: 1530, y: 3450, z: 0.88 }, ease.lin],
  [27.5, { x: 1010, y: 3880, z: 0.95 }, ease.inOut],
  [33.5, { x: 960, y: 3930, z: 1.02 }, ease.lin],
  [34.9, { x: 1200, y: 2330, z: 0.41 }, ease.inOut],
  [39, { x: 1200, y: 2330, z: 0.435 }, ease.lin],
];

function camAt(keys, t) {
  if (t <= keys[0][0]) return { ...keys[0][1] };
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const [t0, a] = keys[i - 1];
      const [t1, b, fn] = keys[i];
      const p = (fn || ease.inOut)(inv(t0, t1, t));
      return { x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p), z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), p)) };
    }
  }
  return { ...keys[keys.length - 1][1] };
}

function shake(t, cues, amp = 8, dur = 0.22) {
  let x = 0, y = 0;
  for (const c of cues) {
    const d = t - c;
    if (d >= 0 && d < dur) {
      const k = (1 - d / dur) * amp;
      const s = Math.floor(d * 30);
      x += (hash(s + c * 97) - 0.5) * 2 * k;
      y += (hash(s + c * 97 + 5) - 0.5) * 2 * k;
    }
  }
  return [x, y];
}

// world-space viewport for culling off-screen exhibits
const VIEW = { x0: -1e9, y0: -1e9, x1: 1e9, y1: 1e9 };
function vis(p, r = 420) { return p[0] + r > VIEW.x0 && p[0] - r < VIEW.x1 && p[1] + r > VIEW.y0 && p[1] - r < VIEW.y1; }

const IMPACTS = [CUE.billion, CUE.stopped, CUE.feb, CUE.malware, CUE.fed, CUE.five, CUE.sanctioned, CUE.held, CUE.flagged, CUE.reversed, CUE.m900, CUE.closed];

// ---------- the board ----------

function drawBoard(ctx, t) {
  ctx.fillStyle = PAPERS.cork;
  ctx.fillRect(-400, -400, 3200, 5400);
  // wooden frame edge far away is never seen; add some old pin holes and paper scraps for texture
  const r = rng(5);
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = 'rgba(40, 20, 8, 0.35)';
    ctx.beginPath(); ctx.arc(r() * 2400, r() * 4600, 1.5 + r() * 1.5, 0, TAU); ctx.fill();
  }
  for (let i = 0; i < 9; i++) {
    const x = r() * 2400, y = r() * 4600;
    ctx.save(); ctx.translate(x, y); ctx.rotate(r() - 0.5); ctx.globalAlpha = 0.55;
    torn(ctx, rectPts(-40, -30, 80 + r() * 60, 50 + r() * 40), { paper: r() < 0.5 ? 'newsprint' : 'manila', seed: i + 60, amp: 3, depth: 0.4 });
    ctx.restore();
  }

  drawStrings(ctx, t);

  if (vis(POS.folder, 520)) manilaFolder(ctx, POS.folder[0], POS.folder[1], 760, 520, -0.03, prog(t, CUE.folder, CUE.folder + 0.35, ease.back), t, CUE.feb + 0.05);
  // printer exhibit (drawn card)
  if (vis(POS.printer)) drawPrinterCard(ctx, t);
  if (vis(POS.bank)) exhibitPhoto(ctx, POS.bank[0], POS.bank[1], 440, 0.05, TEX.p_bank, 'Bangladesh Bank, Dhaka', 'A', prog(t, CUE.bangladesh - 0.05, CUE.bangladesh + 0.25, ease.back));

  if (vis(POS.slips, 700)) drawSlipStack(ctx, t);
  if (vis(POS.count)) stickyNote(ctx, POS.count[0], POS.count[1], 250, -0.08, 'sticky', ['35', 'orders!'], prog(t, CUE.n35, CUE.n35 + 0.25, ease.back), { size: 70 });
  if (vis(POS.fed)) exhibitPhoto(ctx, POS.fed[0], POS.fed[1], 460, -0.04, TEX.p_fed, 'NY Federal Reserve', 'B', prog(t, CUE.fed - 0.1, CUE.fed + 0.2, ease.back));
  // $951,000,000 in marker
  const mp = inv(CUE.m951 - 0.05, CUE.m951 + 0.7, t);
  if (mp > 0) {
    writeText(ctx, '$951,000,000', POS.m951[0], POS.m951[1], { size: 150, align: 'center', font: 'Caveat Brush', weight: 400, color: '#c81e1e', progress: mp, rot: -0.04 });
    ink(ctx, [[POS.m951[0] - 380, POS.m951[1] + 40], [POS.m951[0], POS.m951[1] + 30], [POS.m951[0] + 390, POS.m951[1] + 10]], { w: 9, color: '#c81e1e', progress: inv(CUE.m951 + 0.6, CUE.m951 + 0.9, t), seed: 9 });
    typed(ctx, 'requested - 1 weekend', POS.m951[0], POS.m951[1] + 100, 40, inv(CUE.m951 + 0.7, CUE.m951 + 1.2, t), { align: 'center', color: 'rgba(250,244,230,0.9)' });
  }

  if (vis(POS.chips)) exhibitPhoto(ctx, POS.chips[0], POS.chips[1], 460, -0.05, TEX.p_chips, 'laundered via casinos', 'C', prog(t, CUE.m81 - 0.05, CUE.m81 + 0.25, ease.back));
  if (vis(POS.gone)) stickyNote(ctx, POS.gone[0], POS.gone[1], 270, 0.07, 'stickyPink', ['$81M', 'GONE'], prog(t, CUE.vanishes, CUE.vanishes + 0.25, ease.back), { size: 76 });
  if (vis(POS.chips, 900)) drawVanishingCash(ctx, t);

  if (vis(POS.sticky1)) stickyNote(ctx, POS.sticky1[0], POS.sticky1[1], 300, 0.06, 'sticky', ['MISTAKE', '#1'], prog(t, CUE.mistake1 - 0.1, CUE.mistake1 + 0.2, ease.back), { size: 74, pinColor: '#d8342c' });
  if (vis(POS.sign, 500)) jupiterSign(ctx, POS.sign[0], POS.sign[1], 0.04, prog(t, CUE.jupiter - 0.08, CUE.jupiter + 0.22, ease.back));
  markerCircle(ctx, POS.sign[0] - 30, POS.sign[1] + 8, 280, 105, inv(CUE.jupiter2, CUE.jupiter2 + 0.45, t), 12);
  if (vis(POS.tanker)) exhibitPhoto(ctx, POS.tanker[0], POS.tanker[1], 460, 0.04, TEX.p_tanker, 'oil tanker "JUPITER"', 'D', prog(t, CUE.jupiter2 + 0.3, CUE.jupiter2 + 0.6, ease.back), { capSize: 38 });
  stamp(ctx, 'SANCTIONED', POS.tanker[0], POS.tanker[1] - 30, -0.18, 70, t, CUE.sanctioned);
  if (vis(POS.bundle, 600)) drawBundle(ctx, t);

  if (vis(POS.sticky2)) stickyNote(ctx, POS.sticky2[0], POS.sticky2[1], 300, -0.05, 'stickyPink', ['MISTAKE', '#2'], prog(t, CUE.mistake2 - 0.1, CUE.mistake2 + 0.2, ease.back), { size: 74, pinColor: '#d8342c' });
  if (vis(POS.slip2, 700)) drawFandationSlip(ctx, t);

  // finale highlights
  const hs = inv(CUE.street, CUE.street + 0.8, t), ht = inv(CUE.typo - 0.1, CUE.typo + 0.7, t);
  if (hs > 0) highlightRing(ctx, POS.sign[0], POS.sign[1], 360, hs);
  if (ht > 0) highlightRing(ctx, POS.slip2[0] + 60, POS.slip2[1] + 20, 330, ht);
}

function highlightRing(ctx, x, y, r, p) {
  ctx.save();
  const a = Math.sin(Math.min(p, 1) * Math.PI) * 0.9 + (p >= 1 ? 0.45 : 0);
  ctx.globalAlpha = clamp(a);
  ctx.strokeStyle = PAL.yellow;
  ctx.lineWidth = 16;
  ctx.shadowColor = 'rgba(255, 210, 31, 0.9)';
  ctx.shadowBlur = 40 * RS;
  ctx.beginPath(); ctx.arc(x, y, r * lerp(1.25, 1, ease.out(clamp(p * 2))), 0, TAU); ctx.stroke();
  ctx.restore();
}

function drawStrings(ctx, t) {
  const S = (a, b, t0, dur = 0.5, sag = 50) => redString(ctx, a, b, prog(t, t0, t0 + dur, ease.out), sag);
  const top = (p, dy) => [p[0], p[1] - dy];
  S(top(POS.bank, 280), top(POS.printer, 250), CUE.logs - 0.2, 0.6);
  S(top(POS.bank, 280), top(POS.slips, 90), CUE.weekend - 0.1, 0.6, 80);
  S(top(POS.slips, 90), top(POS.fed, 260), CUE.fed, 0.5, 70);
  S(top(POS.fed, 260), top(POS.chips, 260), CUE.m81 - 0.1, 0.6, 90);
  S(top(POS.fed, 260), [POS.sign[0] + 250, POS.sign[1] - 55], CUE.headed, 0.7, 60);
  S([POS.sign[0] + 250, POS.sign[1] - 55], top(POS.tanker, 260), CUE.jupiter2 + 0.2, 0.5, 40);
  S(top(POS.fed, 260), top(POS.slip2, 190), CUE.transfer - 0.1, 0.7, 120);
}

function drawPrinterCard(ctx, t) {
  const k = prog(t, CUE.malware - 0.1, CUE.malware + 0.2, ease.back);
  if (k <= 0) return;
  const [x, y] = POS.printer;
  const w = 460, h = 530;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.05 + (1 - k) * 0.25);
  ctx.scale(lerp(1.35, 1, k), lerp(1.35, 1, k));
  cut(ctx, roughen(rectPts(-w / 2, -h / 2, w, h), 0.5, 77, 20), { paper: 'white', depth: 1.5 });
  const pw = w - 32;
  ctx.save();
  ctx.translate(-pw / 2, -h / 2 + 16);
  ctx.beginPath(); ctx.rect(0, 0, pw, pw); ctx.clip();
  printerDrawing(ctx, pw, pw, t, CUE.jams);
  ctx.restore();
  writeText(ctx, 'logs every transfer', 0, h / 2 - 20, { size: 40, align: 'center', font: 'Caveat', weight: 700, boil: 0.5 });
  evidenceTag(ctx, w / 2 - 60, -h / 2 + 50, 'A2', 0.12);
  pushPin(ctx, 0, -h / 2 + 8);
  ctx.restore();
  stamp(ctx, 'JAMMED', x + 20, y + 150, 0.14, 60, t, CUE.jams + 0.25);
}

function drawSlipStack(ctx, t) {
  const [cx, cy] = POS.slips;
  const t0 = CUE.weekend - 0.05;
  for (let i = 0; i < 35; i++) {
    const ti = t0 + i * 0.019;
    const d = t - ti;
    if (d < 0) break;
    const k = ease.out(clamp(stepT(d, 30) / 0.16));
    const r = rng(i * 13 + 1);
    const x = cx + (r() - 0.5) * 70 + (1 - k) * (r() - 0.5) * 900;
    const y = cy + (r() - 0.5) * 60 - i * 1.4 - (1 - k) * 700;
    const rot = (r() - 0.5) * 0.35;
    const lines = i >= 30 ? [{ text: `ORDER ${35 - i} OF 35` }, { text: 'PAY: USD ' + ['20,000,000', '6,000,000', '30,000,000', '19,995,000', '25,001,000'][i - 30] }] : [{ text: `ORDER ${35 - i} OF 35` }, { text: 'PAY: USD ********' }];
    paymentSlip(ctx, x, y, 360, 200, rot, lines, 1, { seed: i + 3, depth: 0.7 });
    if (i >= 30) {
      const j = i - 30;
      stamp(ctx, 'PAID', x + 70, y + 10, rot - 0.2, 52, t, CUE.five + j * 0.14, { color: 'rgba(30, 140, 70, 0.9)' });
    }
  }
}

function drawVanishingCash(ctx, t) {
  const d = t - CUE.vanishes;
  if (d < 0 || d > 1.8) return;
  const q = stepT(d, 15);
  for (let i = 0; i < 12; i++) {
    const a = -Math.PI / 2 + (hash(i) - 0.5) * 2.2;
    const sp = 260 + hash(i + 7) * 380;
    const x = POS.chips[0] + Math.cos(a) * sp * q, y = POS.chips[1] + Math.sin(a) * sp * q - 60;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(q * (hash(i + 3) - 0.5) * 8);
    ctx.globalAlpha = clamp(1 - q / 1.6);
    cut(ctx, rectPts(-60, -28, 120, 56), { paper: 'sage', depth: 0.8 });
    ctx.strokeStyle = 'rgba(20,60,30,0.6)'; ctx.lineWidth = 2; ctx.strokeRect(-54, -22, 108, 44);
    ctx.fillStyle = 'rgba(20,60,30,0.8)'; ctx.font = "400 30px 'Archivo Black'"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('$', 0, 2);
    ctx.restore();
  }
}

function drawBundle(ctx, t) {
  const k = prog(t, CUE.held - 0.45, CUE.held - 0.15, ease.back);
  if (k <= 0) return;
  const [x, y] = POS.bundle;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.07 + (1 - k) * 0.3);
  ctx.scale(lerp(1.3, 1, k), lerp(1.3, 1, k));
  for (let i = 0; i < 6; i++) paymentSlip(ctx, (hash(i) - 0.5) * 16, -i * 3, 380, 210, (hash(i + 4) - 0.5) * 0.06, [{ text: 'ORDER ** OF 35' }, { text: 'PAY: USD ********' }], 1, { seed: 40 + i, depth: 0.5 });
  cut(ctx, rectPts(-14, -120, 28, 230), { paper: 'coral', depth: 0.4 });
  stickyNote(ctx, 0, 150, 230, 0.05, 'sticky', ['30 orders', '$850M'], 1, { size: 52, pin: false });
  ctx.restore();
  stamp(ctx, 'HELD', x, y - 20, -0.15, 110, t, CUE.held);
}

function drawFandationSlip(ctx, t) {
  const k = prog(t, CUE.transfer - 0.15, CUE.transfer + 0.15, ease.back);
  if (k <= 0) return;
  const [x, y] = POS.slip2;
  const w = 700, h = 400;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.03 + (1 - k) * 0.2);
  ctx.scale(lerp(1.3, 1, k), lerp(1.3, 1, k));
  const lines = [
    { text: 'AMOUNT:  USD 20,000,000', size: 30 },
    { text: 'TO:  PAN ASIA BANK, SRI LANKA', size: 30 },
    { text: 'BENEFICIARY:', size: 30 },
    { text: 'SHALIKA FANDATION', size: 50 },
  ];
  paymentSlip(ctx, 0, 0, w, h, 0, lines, inv(CUE.transfer, CUE.fandation - 0.35, t), { seed: 91, depth: 1.5, header: 'SWIFT  MT103  -  PAYMENT ORDER' });
  pushPin(ctx, 0, -h / 2 + 12, '#2d6fd1');
  // circle the typo + note
  const cp = inv(CUE.fandation, CUE.fandation + 0.45, t);
  markerCircle(ctx, 60, 150, 165, 40, cp, 14);
  if (cp > 0.8) writeText(ctx, 'sp?', 300, 90, { size: 70, font: 'Caveat Brush', weight: 400, color: '#c81e1e', rot: -0.2, progress: inv(CUE.fandation + 0.35, CUE.fandation + 0.6, t) });
  if (cp > 0.5) ink(ctx, [[-50, 170], [70, 176], [230, 168]], { w: 5, color: '#c81e1e', progress: inv(CUE.fandation + 0.2, CUE.fandation + 0.4, t), seed: 15 });
  ctx.restore();
  stamp(ctx, 'FLAGGED', x + 170, y - 250, 0.12, 76, t, CUE.flagged);
  stamp(ctx, 'REVERSED', x + 90, y + 250, 0.1, 84, t, CUE.reversed);
}

// ---------- hook (ransom note) ----------

function drawHook(ctx, t) {
  if (t > 4.75) return;
  const out = prog(t, 4.45, 4.75, ease.in);
  const lines = [
    { cards: SCN.hook.hackers, y: 560, t0: CUE.hacker },
    { cards: SCN.hook.tried, y: 720, t0: CUE.tried, words: [[SCN.hook.tried, CUE.tried], [SCN.hook.to, CUE.to], [SCN.hook.steal, CUE.steal]] },
    { cards: SCN.hook.billion, y: 930, t0: CUE.billion },
    { cards: null, y: 1090, words: [[SCN.hook.from, CUE.from], [SCN.hook.a, CUE.a], [SCN.hook.central, CUE.central], [SCN.hook.bank, CUE.bank]] },
  ];
  const phase2 = prog(t, CUE.two - 0.12, CUE.two + 0.08, ease.in);
  ctx.save();
  ctx.translate(0, out * 1400);
  // phase 1 lines fall away as phase 2 arrives
  ctx.save();
  ctx.translate(0, phase2 * 1500);
  ctx.rotate(phase2 * 0.1);
  for (const ln of lines) {
    const gap = 26;
    const words = ln.words || [[ln.cards, ln.t0]];
    const total = words.reduce((a, [c]) => a + wordWidth(c) + gap, -gap);
    const k = Math.min(1, 940 / total);
    ctx.save();
    ctx.translate(W / 2, ln.y);
    ctx.scale(k, k);
    let x = -total / 2;
    for (const [c, t0] of words) { drawWord(ctx, c, x, 0, t - t0, { align: 'left' }); x += wordWidth(c) + gap; }
    ctx.restore();
  }
  ctx.restore();
  if (t > CUE.two - 0.05) {
    const w2 = wordWidth(SCN.hook.two), wt = wordWidth(SCN.hook.tiny);
    const k2 = Math.min(1, 940 / (w2 + wt + 40));
    ctx.save(); ctx.translate(W / 2, 760); ctx.scale(k2, k2);
    drawWord(ctx, SCN.hook.two, -(w2 + wt + 40) / 2, 0, t - CUE.two, { align: 'left' });
    drawWord(ctx, SCN.hook.tiny, -(w2 + wt + 40) / 2 + w2 + 40, 0, t - CUE.tiny, { align: 'left' });
    ctx.restore();
    const km = Math.min(1, 940 / wordWidth(SCN.hook.mistakes));
    ctx.save(); ctx.translate(W / 2, 960); ctx.scale(km, km);
    drawWord(ctx, SCN.hook.mistakes, 0, 0, t - CUE.mistakes, { });
    ctx.restore();
    stamp(ctx, 'STOPPED', W / 2, 1150, -0.12, 120, t, CUE.stopped, { comp: 'source-over' });
  }
  ctx.restore();
}

// ---------- finale overlay ----------

function drawFinale(ctx, t) {
  const inP = t - CUE.nearly;
  if (inP < 0) return;
  const fade = 1 - prog(t, CUE.street - 0.2, CUE.street + 0.15, ease.lin);
  if (fade > 0) {
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.fillStyle = `rgba(10, 6, 4, ${0.45 * prog(t, CUE.nearly, CUE.nearly + 0.3)})`;
    ctx.fillRect(0, 0, W, H);
    drawWord(ctx, SCN.fin.nearly, W / 2, 640, t - CUE.nearly);
    const kf = Math.min(1, 960 / wordWidth(SCN.fin.m900));
    ctx.save(); ctx.translate(W / 2, 860); ctx.scale(kf, kf);
    drawWord(ctx, SCN.fin.m900, 0, 0, t - CUE.m900, { stagger: 0.02 });
    ctx.restore();
    stamp(ctx, 'SAVED', W / 2, 1040, -0.1, 150, t, CUE.saved, { comp: 'source-over', color: 'rgba(30, 150, 70, 0.95)' });
    ctx.restore();
  }
  stamp(ctx, 'CASE CLOSED', W / 2, 820, -0.14, 130, t, CUE.closed, { comp: 'source-over' });
}

// ---------- captions (channel style: white + yellow keywords) ----------

const KEY = new Set(['FEBRUARY', '2016', 'MALWARE', 'PRINTER', '35', 'NEW', 'YORK', 'FED', '$951', 'MILLION', 'FIVE', '$81', 'CASINOS',
  'ONE', 'JUPITER', 'SANCTIONED', 'HELD', 'TWO', 'FANDATION', 'FLAGGED', '20', 'REVERSED', '900', 'STREET', 'TYPO', 'VANISHES']);

// Hand-set caption groups (word counts), edited for natural reading
const CHUNK_SIZES = [2, 2, 3, 2, 4, 2, 2, 3, 5, 2, 3, 3, 3, 3, 4, 3, 3, 3, 4, 3, 5, 2, 4, 2, 1, 4, 3, 4, 5, 3];

function buildChunks() {
  const words = WORDS.slice(16); // the hook covers the opening sentences
  const chunks = [];
  let i = 0;
  for (const n of CHUNK_SIZES) { chunks.push(words.slice(i, i + n)); i += n; }
  if (i < words.length) chunks.push(words.slice(i));
  return chunks.map((c, k) => ({ words: c, s: c[0].s, e: k < chunks.length - 1 ? Math.min(chunks[k + 1][0].s, c[c.length - 1].e + 0.6) : c[c.length - 1].e + 0.9 }));
}

function drawCaptions(ctx, t) {
  const ch = SCN.chunks.find((c) => t >= c.s - 0.03 && t < c.e);
  if (!ch) return;
  const size = 86;
  ctx.save();
  ctx.font = `400 ${size}px 'Archivo Black'`;
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  const toks = ch.words.map((w) => w.w.replace(/[,.!?]$/g, '').toUpperCase());
  const widths = toks.map((s) => ctx.measureText(s).width);
  const space = size * 0.55;
  const total = widths.reduce((a, b) => a + b, 0) + space * (toks.length - 1);
  const scale = Math.min(1, 940 / total);
  const age = t - ch.s;
  const popS = age < 0.1 ? lerp(0.82, 1.06, age / 0.1) : age < 0.18 ? lerp(1.06, 1, (age - 0.1) / 0.08) : 1;
  ctx.translate(W / 2, 1290);
  ctx.scale(scale * popS, scale * popS);
  let x = -total / 2;
  toks.forEach((s, i) => {
    const w = ch.words[i];
    const active = t >= w.s - 0.03;
    const key = KEY.has(s.replace(/[^A-Z0-9$]/g, '')) || KEY.has(s);
    ctx.save();
    ctx.translate(x + widths[i] / 2, 0);
    const cur = t >= w.s - 0.03 && t < (ch.words[i + 1]?.s ?? ch.e);
    if (cur) ctx.scale(1.05, 1.05);
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 16 * RS; ctx.shadowOffsetY = 6 * RS;
    ctx.lineWidth = 14; ctx.strokeStyle = '#0b0b0b';
    ctx.textAlign = 'center';
    ctx.globalAlpha = active ? 1 : 0.55;
    ctx.strokeText(s, 0, 0);
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = key ? PAL.yellow : '#ffffff';
    ctx.fillText(s, 0, 0);
    ctx.restore();
    x += widths[i] + space;
  });
  ctx.restore();
}

// ---------- composition ----------

function initScenes() {
  SCN.hook = {
    hackers: buildWord('HACKERS', 11, 118), tried: buildWord('TRIED', 21, 92), to: buildWord('TO', 31, 92), steal: buildWord('STEAL', 41, 92),
    billion: buildWord('$1 BILLION', 51, 150), from: buildWord('FROM', 61, 68), a: buildWord('A', 71, 68), central: buildWord('CENTRAL', 81, 68), bank: buildWord('BANK', 91, 68),
    two: buildWord('2', 101, 170), tiny: buildWord('TINY', 111, 140), mistakes: buildWord('MISTAKES', 121, 128),
  };
  SCN.fin = { nearly: buildWord('NEARLY', 201, 90), m900: buildWord('$900 MILLION', 211, 128) };
  SCN.chunks = buildChunks();
  SCN.bufA = makeCanvas(Math.round(W * RS), Math.round(H * RS));
}

function drawComposition(ctx, t) {
  const cam = camAt(CAM, t);
  const [sx, sy] = shake(t, IMPACTS, 9);
  const z = cam.z;
  const m = 60 / z;
  VIEW.x0 = cam.x - W / 2 / z - m; VIEW.x1 = cam.x + W / 2 / z + m;
  VIEW.y0 = cam.y - H / 2 / z - m; VIEW.y1 = cam.y + H / 2 / z + m;
  ctx.save();
  ctx.translate(W / 2 + sx, H / 2 + sy);
  ctx.scale(z, z);
  ctx.translate(-cam.x, -cam.y);
  // teaser board: blurred behind the first line, sharpening as "two tiny mistakes" lands
  const hookDim = 1 - 0.45 * prog(t, 2.9, 3.6, ease.inOut) - 0.55 * prog(t, 4.45, 4.9, ease.inOut);
  if (hookDim > 0) {
    // teaser: the finished board, blurred and dark, behind the ransom-note hook
    ctx.filter = `blur(${(6 * hookDim).toFixed(1)}px) brightness(${lerp(1, 0.38, hookDim).toFixed(2)})`;
  }
  drawBoard(ctx, t < 4.6 ? 60 : t);
  ctx.filter = 'none';
  ctx.restore();

  // warm desk-lamp pool + dark edges
  const g = ctx.createRadialGradient(W * 0.5, H * 0.42, 150, W * 0.5, H * 0.5, H * 0.75);
  g.addColorStop(0, 'rgba(255, 200, 120, 0.06)');
  g.addColorStop(1, 'rgba(8, 4, 2, 0.55)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  drawHook(ctx, t);
  drawFinale(ctx, t);
  if (t > CUE.folder) drawCaptions(ctx, t);
}
