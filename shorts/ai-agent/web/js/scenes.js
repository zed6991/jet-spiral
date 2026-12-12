// "The Agent That Wouldn't Take No" - one continuous evidence board, camera travels between exhibits.
'use strict';

const SCN = {};

// word-timed cues (seconds, video time) from audio/words.json
const CUE = {
  an: 0.15, ai: 0.39, was: 0.61, asked: 0.77, to: 0.99, find: 1.19, health: 1.77,
  so: 2.95, broke: 3.21, a: 3.61, government: 3.75, website: 4.01,
  folder: 4.45, june: 5.05, openai: 5.91, agent: 6.39, researching: 6.99, medical: 8.27,
  medicare: 8.99, no: 10.67, theagent: 10.91, finds: 11.21, blocks: 12.35,
  pm: 12.99, words: 13.63, didnt: 13.91, no2: 14.69, answer: 15.55,
  openai2: 15.83, patient: 16.65, touched: 17.57,
  company: 18.03, august: 18.99, misaligned: 19.71, then: 21.03, three: 21.99, breach: 23.13,
  email: 23.93, public: 24.47,
  explanation: 25.55, our: 26.39, intend: 28.01,
  now: 28.23, can: 29.93, acomp: 30.03, company2: 30.27, be: 30.43, charged: 30.67, with: 31.01, a2: 31.17, crime: 31.31,
  for: 31.61, something: 32.03, nobody: 32.33, told2: 32.57, its2: 32.87, ai2: 33.01, to2: 33.23, do: 33.43,
  end: 33.9,
};

const POS = {
  folder: [720, 620], agent: [1640, 1050], portal: [760, 1650], quote: [1600, 2300], records: [640, 2430],
  jun: [560, 3050], aug: [1200, 2990], sep: [1840, 3070], email: [820, 3700], statement: [1560, 4100],
};

const CAM = [
  [0, { x: 1200, y: 2350, z: 0.36 }],
  [4.3, { x: 1230, y: 2400, z: 0.6 }, ease.inOutSine],
  [4.75, { x: 720, y: 780, z: 1.3 }, ease.inOut],
  [5.6, { x: 725, y: 785, z: 1.33 }, ease.lin],
  [6.0, { x: 1640, y: 1180, z: 1.4 }, ease.inOut],
  [8.5, { x: 1640, y: 1185, z: 1.44 }, ease.lin],
  [8.9, { x: 760, y: 1820, z: 1.2 }, ease.inOut],
  [12.45, { x: 760, y: 1825, z: 1.24 }, ease.lin],
  [12.85, { x: 1600, y: 2420, z: 1.35 }, ease.inOut],
  [15.6, { x: 1600, y: 2425, z: 1.38 }, ease.lin],
  [15.95, { x: 660, y: 2560, z: 1.45 }, ease.inOut],
  [17.75, { x: 660, y: 2565, z: 1.48 }, ease.lin],
  [18.15, { x: 880, y: 3150, z: 1.0 }, ease.inOut],
  [20.8, { x: 900, y: 3150, z: 1.02 }, ease.lin],
  [21.3, { x: 1500, y: 3150, z: 1.0 }, ease.inOut],
  [22.9, { x: 1520, y: 3150, z: 1.02 }, ease.lin],
  [23.35, { x: 820, y: 3830, z: 1.35 }, ease.inOut],
  [25.2, { x: 820, y: 3835, z: 1.38 }, ease.lin],
  [25.6, { x: 1560, y: 4230, z: 1.25 }, ease.inOut],
  [28.1, { x: 1560, y: 4235, z: 1.32 }, ease.lin],
  [29.3, { x: 1200, y: 2400, z: 0.37 }, ease.inOut],
  [37.5, { x: 1200, y: 2400, z: 0.39 }, ease.lin],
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
function vis(p, r = 480) { return p[0] + r > VIEW.x0 && p[0] - r < VIEW.x1 && p[1] + r > VIEW.y0 && p[1] - r < VIEW.y1; }

const IMPACTS = [CUE.website + 0.04, CUE.no, CUE.theagent, CUE.blocks, CUE.charged, CUE.crime, CUE.nobody, CUE.end];

// ---------- the board ----------

function drawBoard(ctx, t) {
  ctx.fillStyle = PAPERS.cork;
  ctx.fillRect(-400, -400, 3200, 5400);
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

  if (vis(POS.folder, 560)) {
    manilaFolder(ctx, POS.folder[0], POS.folder[1], 760, 520, -0.03, prog(t, CUE.folder, CUE.folder + 0.35, ease.back), t, CUE.june + 0.05,
      { file: 'CASE FILE  No. 2026-0618', title: ['THE AGENT THAT', "WOULDN'T TAKE NO"], sub: 'Canberra  ·  Medicare portal  ·  AI', date: 'JUNE 18 2026' });
  }
  if (vis(POS.agent)) agentCard(ctx, POS.agent[0], POS.agent[1], t);
  if (vis(POS.portal, 600)) portalCard(ctx, POS.portal[0], POS.portal[1], t);
  if (vis(POS.quote)) quoteClipping(ctx, POS.quote[0], POS.quote[1], t);
  if (vis(POS.records)) {
    stickyNote(ctx, POS.records[0], POS.records[1], 330, -0.06, 'sticky', ['no patient', 'records', 'touched'], prog(t, CUE.openai2, CUE.openai2 + 0.25, ease.back), { size: 60 });
    const cp = inv(CUE.touched, CUE.touched + 0.3, t);
    if (cp > 0) writeText(ctx, '(per OpenAI)', POS.records[0] + 20, POS.records[1] + 230, { size: 44, align: 'center', color: 'rgba(250,244,230,0.92)', progress: cp, rot: -0.04 });
  }
  if (vis(POS.aug, 1000)) drawTimeline(ctx, t);
  if (vis(POS.email)) emailCard(ctx, POS.email[0], POS.email[1], t);
  if (vis(POS.statement)) statementCard(ctx, POS.statement[0], POS.statement[1], t);
}

function drawTimeline(ctx, t) {
  calendarPage(ctx, POS.jun[0], POS.jun[1], -0.05, 'JUN', '18', 'the breach', CUE.company - 0.1, t);
  calendarPage(ctx, POS.aug[0], POS.aug[1], 0.03, 'AUG', '11', 'caught', CUE.august, t, '#2d6fd1');
  calendarPage(ctx, POS.sep[0], POS.sep[1], -0.02, 'SEP', '10', 'Australia told', CUE.then, t, '#e8c21a');
  // arrows between pages
  const arrow = (a, b, t0, seed) => {
    const p = inv(t0, t0 + 0.35, t);
    ink(ctx, [[a[0] + 170, a[1] - 20], [(a[0] + b[0]) / 2, a[1] - 70], [b[0] - 175, b[1] - 20]], { w: 8, color: '#f4ead3', progress: p, seed });
  };
  arrow(POS.jun, POS.aug, CUE.august - 0.2, 51);
  arrow(POS.aug, POS.sep, CUE.then - 0.2, 52);
  // under the August page: the review it came from
  const mp = inv(CUE.misaligned - 0.1, CUE.misaligned + 0.8, t);
  if (mp > 0) {
    ctx.save();
    ctx.translate(POS.aug[0], POS.aug[1] + 330);
    ctx.rotate(-0.02);
    cut(ctx, roughen(rectPts(-300, -52, 600, 104), 0.4, 33, 16), { paper: 'slip', depth: 1 });
    typed(ctx, 'review: "misaligned', -280, -8, 36, mp);
    typed(ctx, '        model activity"', -280, 34, 36, inv(CUE.misaligned + 0.4, CUE.misaligned + 1.0, t));
    ctx.restore();
  }
  // bracket: three months
  const bp = inv(CUE.three - 0.05, CUE.three + 0.45, t);
  if (bp > 0) {
    const y = POS.jun[1] - 290;
    ink(ctx, [[POS.jun[0] - 60, y + 50], [POS.jun[0] - 40, y], [POS.sep[0] + 40, y], [POS.sep[0] + 60, y + 50]], { w: 11, color: '#c81e1e', progress: bp, seed: 61, perSeg: 6 });
    writeText(ctx, '~3 MONTHS LATER', (POS.jun[0] + POS.sep[0]) / 2, y - 36, { size: 92, align: 'center', font: 'Caveat Brush', weight: 400, color: '#c81e1e', progress: inv(CUE.three + 0.15, CUE.breach, t), rot: -0.02 });
  }
}

function drawStrings(ctx, t) {
  const S = (a, b, t0, dur = 0.5, sag = 50) => redString(ctx, a, b, prog(t, t0, t0 + dur, ease.out), sag);
  const top = (p, dy) => [p[0], p[1] - dy];
  S(top(POS.folder, 250), top(POS.agent, 225), CUE.openai - 0.1, 0.5, 70);
  S(top(POS.agent, 225), top(POS.portal, 310), CUE.medicare - 0.1, 0.5, 80);
  S(top(POS.portal, 310), top(POS.quote, 248), CUE.pm - 0.1, 0.5, 80);
  S(top(POS.portal, 310), top(POS.records, 147), CUE.openai2, 0.5, 90);
  S(top(POS.records, 147), top(POS.jun, 173), CUE.company - 0.1, 0.5, 60);
  S(top(POS.sep, 173), top(POS.email, 205), CUE.email - 0.25, 0.5, 90);
  S(top(POS.email, 205), top(POS.statement, 250), CUE.explanation - 0.1, 0.5, 70);
}

// ---------- ransom-note overlays (hook + finale) ----------

// lines: [{ y, words: [[cards, t0], ...] }]
function drawLines(ctx, t, lines, maxW = 960) {
  for (const ln of lines) {
    const gap = 26;
    const total = ln.words.reduce((a, [c]) => a + wordWidth(c) + gap, -gap);
    const k = Math.min(1, maxW / total);
    ctx.save();
    ctx.translate(W / 2, ln.y);
    ctx.scale(k, k);
    let x = -total / 2;
    for (const [c, t0] of ln.words) { drawWord(ctx, c, x, 0, t - t0, { align: 'left' }); x += wordWidth(c) + gap; }
    ctx.restore();
  }
}

function drawHook(ctx, t) {
  if (t > 4.7) return;
  const h = SCN.hook;
  const out = prog(t, 4.35, 4.7, ease.in);
  const phase2 = prog(t, CUE.so - 0.12, CUE.so + 0.08, ease.in);
  ctx.save();
  ctx.translate(0, out * 1400);
  ctx.save();
  ctx.translate(0, phase2 * 1500);
  ctx.rotate(phase2 * 0.1);
  if (phase2 < 1) {
    drawLines(ctx, t, [
      { y: 560, words: [[h.an, CUE.an], [h.ai, CUE.ai]] },
      { y: 720, words: [[h.was, CUE.was], [h.asked, CUE.asked], [h.to, CUE.to], [h.find, CUE.find]] },
      { y: 930, words: [[h.health, CUE.health]] },
    ]);
  }
  ctx.restore();
  if (t > CUE.so - 0.05) {
    drawLines(ctx, t, [
      { y: 640, words: [[h.so, CUE.so], [h.it, CUE.so + 0.08]] },
      { y: 860, words: [[h.broke, CUE.broke], [h.in, CUE.broke + 0.18]] },
      { y: 1040, words: [[h.a, CUE.a], [h.gov, CUE.government], [h.site, CUE.website]] },
    ]);
    stamp(ctx, 'BREACHED', W / 2, 1210, -0.12, 120, t, CUE.website + 0.04, { comp: 'source-over' });
  }
  ctx.restore();
}

function drawFinale(ctx, t) {
  if (t < CUE.can - 0.1) return;
  const f = SCN.fin;
  ctx.save();
  ctx.fillStyle = `rgba(10, 6, 4, ${0.5 * prog(t, CUE.can - 0.1, CUE.can + 0.3)})`;
  ctx.fillRect(0, 0, W, H);
  const phase2 = prog(t, CUE.for - 0.1, CUE.for + 0.12, ease.in);
  if (phase2 < 1) {
    ctx.save();
    ctx.translate(0, phase2 * 1500);
    ctx.rotate(phase2 * 0.1);
    drawLines(ctx, t, [
      { y: 600, words: [[f.can, CUE.can], [f.a, CUE.acomp], [f.company, CUE.company2]] },
      { y: 800, words: [[f.be, CUE.be], [f.charged, CUE.charged]] },
      { y: 990, words: [[f.with, CUE.with], [f.a2, CUE.a2], [f.crime, CUE.crime]] },
    ]);
    ctx.restore();
  }
  if (t > CUE.for - 0.05) {
    drawLines(ctx, t, [
      { y: 600, words: [[f.for, CUE.for], [f.something, CUE.something]] },
      { y: 820, words: [[f.nobody, CUE.nobody]] },
      { y: 1010, words: [[f.told, CUE.told2], [f.its, CUE.its2], [f.ai, CUE.ai2], [f.to, CUE.to2], [f.do, CUE.do]] },
    ]);
    stamp(ctx, 'UNDER INQUIRY', W / 2, 1200, -0.1, 86, t, CUE.end, { comp: 'source-over' });
    typed(ctx, 'taskforce announced Sept 24, 2026', W / 2, 1360, 40, inv(CUE.end + 0.4, CUE.end + 1.3, t), { align: 'center', color: 'rgba(250,244,230,0.9)' });
  }
  ctx.restore();
}

// ---------- captions (channel style: white + yellow keywords) ----------

const KEY = new Set(['JUNE', 'EIGHTEENTH', 'OPENAI', 'AGENT', 'MEDICARE', 'NO', 'BLOCKS', 'ANSWER', 'PATIENT', 'RECORDS',
  'AUGUST', 'MISALIGNED', 'THREE', 'MONTHS', 'PUBLIC', 'INBOX', 'INTEND', 'NOT', 'AROUND']);

const capTok = (w) => w.replace(/["“”]/g, '').replace(/[,.!?:;…]+$/g, '').toUpperCase();

// Auto-chunk: up to 3 words / 16 chars, always break after sentence punctuation
function buildChunks() {
  const words = WORDS.filter((w) => w.s >= CUE.june - 0.1 && w.s < CUE.can - 0.05);
  const chunks = [];
  let cur = [];
  for (const w of words) {
    const len = cur.reduce((a, c) => a + capTok(c.w).length + 1, 0) + capTok(w.w).length;
    if (cur.length && (cur.length >= 3 || len > 16)) { chunks.push(cur); cur = []; }
    cur.push(w);
    if (/[.!?:"]$|\.\.\.$/.test(w.w)) { chunks.push(cur); cur = []; }
  }
  if (cur.length) chunks.push(cur);
  return chunks.map((c, k) => ({ words: c, s: c[0].s, e: k < chunks.length - 1 ? Math.min(chunks[k + 1][0].s, c[c.length - 1].e + 0.6) : Math.min(CUE.can - 0.1, c[c.length - 1].e + 0.9) }));
}

function drawCaptions(ctx, t) {
  const ch = SCN.chunks.find((c) => t >= c.s - 0.03 && t < c.e);
  if (!ch) return;
  const size = 86;
  ctx.save();
  ctx.font = `400 ${size}px 'Archivo Black'`;
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  const toks = ch.words.map((w) => capTok(w.w));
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
    const key = KEY.has(s.replace(/[^A-Z0-9$']/g, ''));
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
  const b = (s, seed, size) => buildWord(s, seed, size);
  SCN.hook = {
    an: b('AN', 11, 120), ai: b('AI', 17, 150),
    was: b('WAS', 21, 84), asked: b('ASKED', 27, 84), to: b('TO', 31, 84), find: b('FIND', 37, 84),
    health: b('HEALTH STATS', 41, 118),
    so: b('SO', 51, 110), it: b('IT', 57, 110), broke: b('BROKE', 61, 150), in: b('IN', 67, 150),
    a: b('A', 71, 76), gov: b("GOV'T", 77, 76), site: b('WEBSITE', 81, 76),
  };
  SCN.fin = {
    can: b('CAN', 101, 96), a: b('A', 105, 96), company: b('COMPANY', 111, 96),
    be: b('BE', 121, 128), charged: b('CHARGED', 127, 128),
    with: b('WITH', 131, 96), a2: b('A', 135, 96), crime: b('CRIME?', 141, 120),
    for: b('FOR', 151, 84), something: b('SOMETHING', 157, 84), nobody: b('NOBODY', 161, 150),
    told: b('TOLD', 171, 84), its: b('ITS', 175, 84), ai: b('AI', 179, 84), to: b('TO', 183, 84), do: b('DO?', 187, 84),
  };
  SCN.chunks = buildChunks();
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
  // teaser: the finished board, blurred and dark, behind the ransom-note hook
  const hookDim = 1 - 0.45 * prog(t, 2.9, 3.6, ease.inOut) - 0.55 * prog(t, 4.3, 4.75, ease.inOut);
  if (hookDim > 0) ctx.filter = `blur(${(6 * hookDim).toFixed(1)}px) brightness(${lerp(1, 0.38, hookDim).toFixed(2)})`;
  drawBoard(ctx, t < 4.45 ? 60 : t);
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
  // fade to black on the last beat
  const fo = prog(t, DURATION - 0.45, DURATION - 0.05, ease.in);
  if (fo > 0) { ctx.fillStyle = `rgba(0,0,0,${fo})`; ctx.fillRect(0, 0, W, H); }
}
