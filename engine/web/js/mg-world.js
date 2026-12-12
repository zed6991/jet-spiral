// World-news briefing kit for the mograph style ("What's happening in the world right now").
// Scene types (short.json "scenes"; every extra field is a narration cue):
//   wHook    {world, right, minute}                  title over a globe rushing in
//   wChapter {num, title}                              colour-bar wipe + giant numeral, story progress tick
//   wHormuz  {name, narrow, fifth, iran, months, america, shut}
//   wOil     {over, hundred, barrel}
//   wCarrier {third, ten, sailors}
//   wRial    {crashed, dollar, million, rials}
//   wIraq    {years, invasion, last, left, holiday}
//   wRussia  {growing, fourth, million, soldiers}
//   wOutro   {strait, fuel}
'use strict';

MGKIT.highlights = [
  { names: ['Iran'], color: [1.0, 0.30, 0.06] },
  { names: ['Iraq'], color: [0.05, 0.95, 0.62] },
  { names: ['Russia'], color: [1.0, 0.06, 0.16] },
  { names: ['United States of America'], color: [0.15, 0.45, 1.0] },
];
MGKIT.detail = { box: [46, 20, 64, 32], ppd: 220, hi: ['Iran'] };
MGKIT.cam0 = { lon: 5, lat: 8, dist: 16, cx: 540, cy: 1010 };

const STRAIT = [56.44, 26.62];
// shipping lane: Persian Gulf -> north of Musandam -> Gulf of Oman
const LANE = [[50.6, 27.15], [52.4, 26.55], [54.2, 26.05], [55.2, 26.2], [55.9, 26.42], [56.3, 26.6], [56.6, 26.58], [56.8, 26.3], [57.05, 25.9], [57.5, 25.4], [58.4, 24.7], [60.2, 23.8]];
const LANE_S = spline(LANE, 10);
// where along the lane the strait closes: the lane point nearest the narrows
const GATE_F = (() => { let bi = 0, bd = 1e9; LANE_S.forEach(([lo, la], i) => { const d = (lo - STRAIT[0]) ** 2 + (la - STRAIT[1]) ** 2; if (d < bd) { bd = d; bi = i; } }); return bi / (LANE_S.length - 1); })();
const W_ = { chapters: [] };

const panel = (c, x, y, w, h, k, o = {}) => {
  if (k <= 0) return;
  c.save();
  c.globalAlpha *= clamp(k * 1.6);
  const e = 1 - ease.outQuint(clamp(k));
  c.beginPath(); c.roundRect(x, y + e * 40, w, h, 26);
  c.fillStyle = o.bg || 'rgba(5,9,24,0.74)'; c.fill();
  c.lineWidth = 2; c.strokeStyle = o.line || 'rgba(120,170,255,0.22)'; c.stroke();
  c.restore();
  brackets(c, x, y + e * 40, w, h, k, o.accent || C.cyan, 30, 4);
};
const kicker = (c, str, x, y, t, at, col = C.cyan, align = 'center') => {
  if (t < at) return;
  const k = prog(t, at, at + 0.35, ease.outQuint);
  c.save(); c.globalAlpha *= k;
  const w = measure(c, str, { size: 26, weight: 800, ls: 6 });
  const x0 = align === 'left' ? x : x - w / 2;
  c.fillStyle = col; c.fillRect(x0 - 26, y - 4, 12 * k, 8);
  tx(c, str, x0 + (w / 2) * (align === 'left' ? 1 : 1), y, { size: 26, weight: 800, ls: 6, color: col });
  c.restore();
};
const fadeOut = (t, at, d = 0.3) => 1 - prog(t, at, at + d, ease.in);

// ---------- ships on the Hormuz lane (shared by wHormuz and wOutro)

function drawLane(c, t, shutAt, alpha = 1) {
  const pts = LANE_S.map(([lo, la]) => gproj(lo, la));
  const closed = t >= shutAt;
  c.save(); c.globalAlpha *= alpha;
  // lane glow
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
  c.strokeStyle = closed ? 'rgba(255,46,77,0.35)' : 'rgba(255,150,40,0.28)'; c.lineWidth = 16; c.stroke();
  c.setLineDash([14, 16]); c.lineDashOffset = closed ? 0 : -t * 60;
  c.strokeStyle = closed ? C.red : C.amber; c.lineWidth = 3.5; c.shadowColor = c.strokeStyle; c.shadowBlur = 14; c.stroke();
  c.setLineDash([]); c.shadowBlur = 0;
  // ships
  const N = 14, speed = 0.055;
  const fAt = (i, tt) => i / N + tt * speed;
  const ships = [];
  for (let i = 0; i < N; i++) {
    let f;
    if (!closed) f = fAt(i, t) % 1;
    else {
      const f0 = fAt(i, shutAt) % 1;
      f = f0 + (t - shutAt) * speed * Math.exp(-(t - shutAt) * 0.6);
      if (f0 >= GATE_F) { f = f0 + (t - shutAt) * speed; if (f > 1) continue; }
      ships.push({ i, f0, f, behind: f0 < GATE_F });
      continue;
    }
    ships.push({ i, f, behind: false });
  }
  if (closed) {  // queue up behind the gate
    const q = ships.filter((s) => s.behind).sort((a, b) => b.f0 - a.f0);
    q.forEach((s, r) => { s.f = Math.min(s.f, GATE_F - 0.012 - r * 0.026); });
  }
  for (const s of ships) {
    const p = along(pts, s.f);
    const fade = Math.min(clamp(s.f / 0.06), clamp((1 - s.f) / 0.06));
    c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.globalAlpha *= fade;
    c.shadowColor = closed && s.behind ? C.red : '#ffd28a'; c.shadowBlur = 16;
    ICON.tanker(c, 1.0, closed && s.behind ? '#ff8a9a' : '#fff1d6');
    c.restore();
  }
  c.restore();
  return pts;
}

// ---------- scenes

MGKIT.scenes.wHook = {
  cues: ['world', 'right', 'minute'],
  cam: (sc) => [{ at: 0, dur: 3.1, lon: 48, lat: 24, dist: 5.2, cy: 1060, ease: ease.outQuint }],
  fx(f, sc, t) { f.zoom += 0.22 * (1 - prog(t, 0, 0.9, ease.out)); f.expo *= prog(t, 0, 0.35); f.ca += 0.006 * (1 - prog(t, 0, 0.8)); },
  sfx(sc, S) { S('riser', 0, { dur: 1.2 }); S('slap', sc.T.world); S('slap', sc.T.right); S('sample', sc.T.minute, { name: 'select' }); },
  review: (sc) => [1.0, 2.6],
  draw(c, sc, t) {
    const out = sc.T.end - 0.12;
    kicker(c, 'WORLD BRIEF  ·  OCTOBER 2026', W / 2, 330, t, 0.25, C.cyan);
    riseText(c, 'THE WORLD', W / 2, 450, t, sc.T.world - 0.1, { size: 150, out, color: C.ink });
    riseText(c, 'RIGHT NOW', W / 2, 610, t, sc.T.right - 0.05, { size: 150, out, outline: C.orange, outlineW: 5 });
    // stopwatch sweep: "under a minute"
    if (t >= sc.T.minute - 0.1) {
      const k = prog(t, sc.T.minute - 0.1, sc.T.minute + 0.25, ease.outQuint) * fadeOut(t, out);
      c.save(); c.globalAlpha *= k; c.translate(W / 2, 760);
      const sweep = prog(t, sc.T.minute, sc.T.end, ease.lin);
      c.beginPath(); c.roundRect(-210, -40, 420, 80, 40); c.fillStyle = 'rgba(5,9,24,0.8)'; c.fill();
      c.strokeStyle = C.orange; c.lineWidth = 3; c.stroke();
      c.beginPath(); c.arc(-160, 0, 22, 0, TAU); c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 6; c.stroke();
      c.beginPath(); c.arc(-160, 0, 22, -Math.PI / 2, -Math.PI / 2 + TAU * sweep); c.strokeStyle = C.orange; c.stroke();
      tx(c, 'UNDER 60 SECONDS', 26, 2, { size: 30, weight: 800, ls: 4 });
      c.restore();
    }
  },
};

MGKIT.scenes.wChapter = {
  pre: 0.3, post: 0,
  fx(f, sc, t) { const k = kick(t, sc.T.at - 0.05, 0.7); f.zoom += 0.16 * k; f.ca += 0.01 * k; },
  sfx(sc, S) { S('whoosh', sc.T.at - 0.5, { gain: -22 }); S('sample', sc.T.at + 0.24, { name: 'impactMetal_light', rate: 0.8, gain: -22 }); },
  review: (sc) => [sc.T.at + 0.05],
  draw(c, sc, t) {
    const a = sc.T.at - 0.28, p = inv(a, a + 0.8, t);
    if (p > 0 && p < 1) {
      barWipe(c, p);
      const cover = clamp(Math.min((p - 0.28) / 0.08, (0.62 - p) / 0.08));
      if (cover > 0) {
        c.save(); c.globalAlpha *= cover;
        const s = lerp(1.25, 1, ease.outQuint(clamp((p - 0.28) / 0.34)));
        c.translate(W / 2, H / 2 - 40); c.scale(s, s);
        tx(c, sc.num, 0, 0, { size: 520, face: 'Archivo Black', weight: 400, color: '#05070f' });
        tx(c, sc.title, 0, 330, { size: 54, weight: 800, ls: 10, color: '#05070f' });
        c.restore();
      }
    }
    // giant ghost numeral behind the story
    const g = prog(t, sc.T.at + 0.3, sc.T.at + 0.8) * fadeOut(t, sc.T.end - 0.3);
    if (g > 0) tx(c, sc.num, 70, 590, { size: 330, face: 'Archivo Black', weight: 400, align: 'left', color: null, outline: 'rgba(120,170,255,0.16)', outlineW: 3, alpha: g });
  },
};

MGKIT.scenes.wHormuz = {
  post: 0.2,
  cues: ['name', 'narrow', 'fifth', 'iran', 'months', 'america', 'shut'],
  cam: (sc) => [
    { at: sc.T.at - 0.55, dur: 1.5, lon: STRAIT[0] + 0.15, lat: STRAIT[1] + 0.05, dist: 1.34, cy: 900 },
    { at: sc.T.narrow - 0.2, dur: 1.0, dist: 1.12, lon: STRAIT[0], lat: STRAIT[1], ease: ease.outQuint },
    { at: sc.T.fifth - 0.2, dur: 1.2, dist: 1.3 },
    { at: sc.T.iran - 0.15, dur: 1.0, lon: 54.2, lat: 30.2, dist: 2.25, cy: 880 },
    { at: sc.T.shut - 0.3, dur: 0.55, lon: STRAIT[0], lat: STRAIT[1] + 0.08, dist: 1.25, cy: 900, ease: ease.outQuint },
  ],
  fx(f, sc, t) {
    const zc = (lo, la) => { const p = gproj(lo, la); return [p.x / W, 1 - p.y / H]; };
    f.zoom += 0.2 * kick(t, sc.T.at - 0.4, 1.0) + 0.24 * kick(t, sc.T.shut - 0.25, 0.6);
    if (t > sc.T.shut - 0.4) f.zoomC = zc(...STRAIT);
    f.hiW[0] = prog(t, sc.T.iran - 0.1, sc.T.iran + 0.5) * (1 - 0.55 * prog(t, sc.T.shut, sc.T.shut + 0.6));
    f.pulse = { lon: STRAIT[0], lat: STRAIT[1], r: ((t - sc.T.name) * 0.03) % 0.03, w: 0.0014, a: prog(t, sc.T.name, sc.T.name + 0.2), col: t > sc.T.shut ? [1, 0.1, 0.2] : [1, 0.5, 0.1] };
    const sk = kick(t, sc.T.shut, 0.5);
    f.shake += 22 * sk; f.flash += 0.22 * sk; f.flashCol = [1, 0.1, 0.15]; f.ca += 0.012 * sk;
  },
  sfx(sc, S) {
    S('whooshDown', sc.T.at - 0.5); S('sample', sc.T.name, { name: 'forceField', rate: 1.2 }); S('zip', sc.T.narrow);
    S('sample', sc.T.fifth, { name: 'select' }); S('slap', sc.T.iran); S('type', sc.T.months, { dur: 0.6 });
    S('whoosh', sc.T.shut - 0.3); S('sample', sc.T.shut, { name: 'impactMetal_heavy' }); S('boom', sc.T.shut);
  },
  review: (sc) => [sc.T.name + 0.6, sc.T.fifth + 0.9, sc.T.months + 0.5, sc.T.shut + 0.4],
  draw(c, sc, t) {
    const T = sc.T, end = T.end - 0.05;
    const laneA = prog(t, T.at, T.at + 0.8) * fadeOut(t, end, 0.25);
    const pts = drawLane(c, t, T.shut, laneA);
    // title block
    const titleOut = T.iran - 0.2;
    if (t < titleOut + 0.3) { c.save(); c.globalAlpha *= fadeOut(t, titleOut, 0.25); kicker(c, 'CHOKEPOINT', W / 2, 300, t, T.name - 0.25, C.amber); c.restore(); }
    if (t < titleOut + 0.4) {
      riseText(c, 'STRAIT OF', W / 2, 380, t, T.name - 0.2, { size: 84, out: titleOut });
      riseText(c, 'HORMUZ', W / 2, 480, t, T.name - 0.05, { size: 128, out: titleOut, color: C.amber, glow: 'rgba(255,140,30,0.6)' });
    }
    // width dimension across the narrows
    if (t >= T.narrow && t < T.iran) {
      const a = gproj(56.39, 26.4), b = gproj(56.37, 26.8), k = prog(t, T.narrow, T.narrow + 0.45, ease.outQuint) * fadeOut(t, T.iran - 0.25);
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      c.save(); c.globalAlpha *= k; c.strokeStyle = C.ink; c.lineWidth = 5; c.shadowColor = '#fff'; c.shadowBlur = 12;
      const bx = lerp(mx, b.x, k), by = lerp(my, b.y, k), ax = lerp(mx, a.x, k), ay = lerp(my, a.y, k);
      c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
      for (const p of [[ax, ay], [bx, by]]) { c.beginPath(); c.moveTo(p[0] - 16, p[1]); c.lineTo(p[0] + 16, p[1]); c.stroke(); }
      pill(c, '33 KM AT ITS NARROWEST', clamp(mx - 250, 300, 780), my + 10, t, T.narrow + 0.15, { bg: C.ink, size: 34 });
      c.restore();
    }
    // a fifth of the world's oil: donut
    const dk = prog(t, T.fifth - 0.15, T.fifth + 0.3, ease.outQuint) * fadeOut(t, T.iran - 0.1);
    if (dk > 0) {
      panel(c, 90, 1090, 900, 250, dk, { accent: C.amber });
      c.save(); c.globalAlpha *= dk;
      const cx = 240, cy = 1215, r = 82, fill = 0.2 * prog(t, T.fifth, T.fifth + 0.9, ease.outQuint);
      c.lineWidth = 26; c.strokeStyle = 'rgba(255,255,255,0.10)'; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.stroke();
      c.strokeStyle = C.amber; c.shadowColor = C.orange; c.shadowBlur = 24; c.lineCap = 'butt';
      c.beginPath(); c.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + TAU * fill); c.stroke(); c.shadowBlur = 0;
      tx(c, '1/5', cx, cy + 4, { size: 58, face: 'Archivo Black', weight: 400 });
      riseText(c, "OF THE WORLD'S OIL", 380, 1180, t, T.fifth + 0.1, { size: 46, align: 'left', stagger: 0.012 });
      tx(c, 'SAILS THROUGH THIS GAP', 382, 1245, { size: 28, weight: 800, ls: 4, align: 'left', color: C.amber, alpha: prog(t, T.fifth + 0.4, T.fifth + 0.7) });
      c.restore();
    }
    // Iran at war
    if (t >= T.iran - 0.1 && t < end) {
      const ip = gproj(54.5, 32.6), k = fadeOut(t, T.shut - 0.25, 0.2);
      c.save(); c.globalAlpha *= k * ip.vis;
      riseText(c, 'IRAN', ip.x, ip.y, t, T.iran, { size: 120, color: C.ink, glow: 'rgba(255,90,20,0.7)' });
      c.restore();
      // 8 months at war: segmented bar
      const mk = prog(t, T.months - 0.2, T.months + 0.2, ease.outQuint) * k;
      if (mk > 0) {
        c.save(); c.globalAlpha *= mk;
        kicker(c, 'AT WAR', W / 2, 300, t, T.months - 0.2, C.red);
        const x0 = 150, w = 780, n = 8, gap = 10, sw = (w - gap * (n - 1)) / n;
        for (let i = 0; i < n; i++) {
          const f = prog(t, T.months + i * 0.06, T.months + i * 0.06 + 0.2, ease.outQuint);
          c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(x0 + i * (sw + gap), 350, sw, 26);
          c.fillStyle = C.red; c.shadowColor = C.red; c.shadowBlur = 16; c.fillRect(x0 + i * (sw + gap), 350, sw * f, 26); c.shadowBlur = 0;
          tx(c, ['MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT'][i], x0 + i * (sw + gap) + sw / 2, 400, { size: 20, weight: 800, ls: 2, color: C.dim, alpha: f });
        }
        slotText(c, '8 MONTHS', W / 2, 480, t, T.months, { size: 96, lock: T.months + 0.15, per: 0.05 });
        c.restore();
        if (t >= T.america) {
          const vk = pop(t, T.america, 0.3);
          c.save(); c.translate(W / 2, 575); c.scale(vk, vk);
          tx(c, 'IRAN', -150, 0, { size: 44, face: 'Archivo Black', weight: 400, color: C.orange });
          tx(c, 'VS', 0, 2, { size: 34, weight: 800, color: C.dim });
          tx(c, 'USA', 140, 0, { size: 44, face: 'Archivo Black', weight: 400, color: '#5d9bff' });
          c.restore();
        }
      }
    }
    // the strait slams shut
    if (t >= T.shut - 0.05) {
      const g = along(pts, GATE_F), k = prog(t, T.shut - 0.05, T.shut + 0.12, ease.outQuint) * fadeOut(t, end, 0.25);
      c.save(); c.translate(g.x, g.y); c.rotate(g.a + Math.PI / 2);
      c.globalAlpha *= k;
      c.fillStyle = C.red; c.shadowColor = C.red; c.shadowBlur = 40;
      const len = 150 * k; c.fillRect(-len, -9, len * 2, 18);
      c.restore();
      const s = lerp(2.2, 1, ease.outQuint(prog(t, T.shut, T.shut + 0.18)));
      c.save(); c.globalAlpha *= clamp((t - T.shut) * 8) * fadeOut(t, end, 0.25);
      c.translate(W / 2, 470); c.rotate(-0.06); c.scale(s, s);
      c.lineWidth = 10; c.strokeStyle = C.red; c.shadowColor = C.red; c.shadowBlur = 30;
      c.beginPath(); c.roundRect(-290, -95, 580, 190, 18); c.stroke(); c.shadowBlur = 0;
      tx(c, 'CLOSED', 0, 6, { size: 140, face: 'Archivo Black', weight: 400, color: C.red, glow: 'rgba(255,40,70,0.8)' });
      c.restore();
    }
  },
};

MGKIT.scenes.wOil = {
  cues: ['over', 'hundred', 'barrel'],
  cam: (sc) => [{ at: sc.T.at - 0.1, dur: 1.2, dist: 3.6, cy: 1500, lat: 22, lon: 50, dim: 0.4 }],
  fx(f, sc, t) { f.zoom += 0.12 * kick(t, sc.T.at - 0.05, 0.6); f.hiW[0] = 0.4 * fadeOut(t, sc.T.at, 0.4); },
  sfx(sc, S) { S('whoosh', sc.T.at - 0.1); S('riser', sc.T.over - 0.4, { dur: 0.8 }); S('slap', sc.T.hundred + 0.25); S('sample', sc.T.barrel, { name: 'impactPlate_heavy' }); },
  review: (sc) => [sc.T.hundred + 0.6],
  draw(c, sc, t) {
    const T = sc.T, out = fadeOut(t, T.end - 0.1, 0.25);
    c.save(); c.globalAlpha *= out;
    kicker(c, 'BRENT CRUDE  ·  1 OCT 2026', W / 2, 300, t, T.at, C.amber);
    // price chart
    const pk = prog(t, T.at, T.at + 0.4, ease.outQuint);
    panel(c, 90, 780, 900, 470, pk, { accent: C.amber });
    if (pk > 0) {
      const x0 = 150, x1 = 930, y0 = 1190, y1 = 860;
      const thrY = lerp(y0, y1, 0.62);
      c.save(); c.globalAlpha *= pk;
      c.setLineDash([10, 10]); c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(x0, thrY); c.lineTo(x1, thrY); c.stroke(); c.setLineDash([]);
      tx(c, '$100', x0, thrY - 22, { size: 24, weight: 800, align: 'left', color: C.dim, ls: 2 });
      const N = 60, pts = [];
      for (let i = 0; i <= N; i++) {
        const u = i / N, base = u < 0.12 ? 0.18 : 0.18 + 0.62 * ease.out(clamp((u - 0.12) / 0.5)) + (u > 0.62 ? (u - 0.62) * 0.18 : 0);
        pts.push({ x: lerp(x0, x1, u), y: lerp(y0, y1, base + noise1(u * 14, 5) * 0.05) });
      }
      const end = trace(c, pts, t, T.at + 0.15, T.hundred + 0.35, { color: C.amber, w: 6, glow: C.orange, glowR: 22, ease: ease.inOutSine });
      if (end) {
        const g = c.createLinearGradient(0, y1, 0, y0); g.addColorStop(0, 'rgba(255,140,30,0.28)'); g.addColorStop(1, 'rgba(255,140,30,0)');
        c.fillStyle = g; c.beginPath(); c.moveTo(x0, y0);
        for (const p of pts) { if (p.x > end.x) break; c.lineTo(p.x, p.y); }
        c.lineTo(end.x, end.y); c.lineTo(end.x, y0); c.closePath(); c.fill();
        c.beginPath(); c.arc(end.x, end.y, 11, 0, TAU); c.fillStyle = C.ink; c.shadowColor = C.amber; c.shadowBlur = 30; c.fill(); c.shadowBlur = 0;
      }
      tx(c, 'MARCH', x0, 1222, { size: 22, weight: 800, ls: 3, align: 'left', color: C.dim });
      tx(c, 'OCTOBER', x1, 1222, { size: 22, weight: 800, ls: 3, align: 'right', color: C.dim });
      c.restore();
    }
    // the big number + barrel
    if (t >= T.over - 0.1) {
      const bk = pop(t, T.barrel - 0.15, 0.4);
      if (bk > 0) {
        c.save(); c.translate(205, 560); c.scale(bk, bk); c.rotate(-0.08 * (1 - bk));
        ICON.barrel(c, 1.1, C.ink, 0.15 + 0.7 * prog(t, T.barrel, T.barrel + 0.8, ease.outQuint), t);
        c.restore();
      }
      countText(c, 64, 102, 640, 540, t, T.over - 0.1, T.hundred + 0.4, (v) => '$' + Math.round(v), { size: 220, color: C.ink, glow: 'rgba(255,160,40,0.55)', glowR: 40 });
      riseText(c, 'PER BARREL', 640, 680, t, T.barrel - 0.05, { size: 54, color: C.amber, stagger: 0.015 });
    }
    c.restore();
  },
};

MGKIT.scenes.wCarrier = {
  cues: ['third', 'ten', 'sailors'],
  cam: (sc) => [{ at: sc.T.at - 0.4, dur: 1.4, lon: 62, lat: 15, dist: 2.9, cy: 1020, dim: 0.85 }],
  fx(f, sc, t) { f.hiW[0] = 0.3; f.zoom += 0.1 * kick(t, sc.T.third, 0.5); f.shake += 8 * kick(t, sc.T.third + 0.1, 0.4); },
  sfx(sc, S) {
    S('sample', sc.T.at + 0.3, { name: 'impactMetal_light' }); S('sample', sc.T.at + 0.55, { name: 'impactMetal_light' });
    S('riser', sc.T.third - 0.7, { dur: 0.7 }); S('boom', sc.T.third + 0.1); S('sample', sc.T.ten, { name: 'computerNoise', rate: 1.3 });
  },
  review: (sc) => [sc.T.third + 0.5, sc.T.sailors + 0.4],
  draw(c, sc, t) {
    const T = sc.T, out = fadeOut(t, T.end - 0.1, 0.25);
    c.save(); c.globalAlpha *= out;
    kicker(c, 'US NAVY BUILD-UP', W / 2, 300, t, T.at, '#5d9bff');
    // three carriers
    const xs = [220, 540, 860];
    xs.forEach((x, i) => {
      const at = i < 2 ? T.at + 0.3 + i * 0.25 : T.third;
      const k = i < 2 ? prog(t, at, at + 0.4, ease.outQuint) : prog(t, at, at + 0.5, ease.outQuint);
      if (k <= 0) return;
      c.save();
      c.translate(x + (1 - k) * (i < 2 ? -120 : 400), 470);
      c.globalAlpha *= k;
      const hot = i === 2;
      if (hot) { c.shadowColor = C.orange; c.shadowBlur = 40; }
      ICON.carrier(c, 1.05, hot ? C.ink : 'rgba(150,175,230,0.55)');
      c.restore();
      tx(c, String(i + 1), x, 560, { size: 46, face: 'Archivo Black', weight: 400, color: hot ? C.orange : C.dim, alpha: k });
    });
    if (t >= T.third) {
      pill(c, 'NEW', 860, 380, t, T.third + 0.2, { bg: C.orange, size: 26 });
      riseText(c, 'THIRD AIRCRAFT CARRIER', W / 2, 655, t, T.third + 0.15, { size: 58, stagger: 0.01 });
      tx(c, 'USS THEODORE ROOSEVELT  ·  LEFT SAN DIEGO 1 OCT', W / 2, 712, { size: 22, weight: 800, ls: 3, color: C.dim, alpha: prog(t, T.third + 0.5, T.third + 0.8) });
      // route into the Arabian Sea
      const route = spline([[78, 2], [70, 9], [65, 15], [61.5, 19.5]], 8).map(([lo, la]) => gproj(lo, la));
      const end = trace(c, route, t, T.third + 0.1, T.third + 1.3, { color: C.ink, w: 4, dash: [2, 14], glow: '#8fb6ff' });
      if (end) {
        const a = along(route, prog(t, T.third + 0.1, T.third + 1.3, ease.inOut));
        c.save(); c.translate(a.x, a.y); c.rotate(a.a); ICON.tanker(c, 1.6, C.orange); c.restore();
      }
    }
    // 10,000 sailors + Marines
    const pk = prog(t, T.ten - 0.25, T.ten + 0.15, ease.outQuint);
    panel(c, 90, 1000, 900, 330, pk, { accent: '#5d9bff' });
    if (pk > 0) {
      c.save(); c.globalAlpha *= pk;
      tx(c, 'UP TO', 140, 1060, { size: 26, weight: 800, ls: 4, align: 'left', color: C.dim });
      countText(c, 0, 10000, 140, 1140, t, T.ten, T.ten + 0.9, commas, { size: 120, align: 'left', color: C.ink, glow: 'rgba(90,150,255,0.6)' });
      riseText(c, 'MORE SAILORS + MARINES', 142, 1225, t, T.sailors - 0.1, { size: 36, align: 'left', color: '#8fb6ff', stagger: 0.008 });
      // dot field: each dot = 100 people
      const cols = 10, rows = 10, gx = 640, gy = 1050, s = 26;
      for (let i = 0; i < cols * rows; i++) {
        const at = T.ten + hash(i * 7 + 3) * 0.8;
        const k = pop(t, at, 0.25);
        if (k <= 0) continue;
        c.beginPath(); c.arc(gx + (i % cols) * s + 13, gy + Math.floor(i / cols) * s + 13, 8 * k, 0, TAU);
        c.fillStyle = i % 3 ? '#8fb6ff' : C.ink; c.fill();
      }
      tx(c, '● = 100 PEOPLE', 640, 1312, { size: 18, weight: 800, ls: 2, align: 'left', color: C.dim, alpha: prog(t, T.ten + 0.8, T.ten + 1.1) });
      c.restore();
    }
    c.restore();
  },
};

MGKIT.scenes.wRial = {
  cues: ['crashed', 'dollar', 'million', 'rials'],
  cam: (sc) => [{ at: sc.T.at - 0.3, dur: 1.2, lon: 53.5, lat: 32.4, dist: 2.3, cy: 1300, dim: 0.45 }],
  fx(f, sc, t) {
    f.hiW[0] = 0.3 + 0.4 * prog(t, sc.T.at, sc.T.at + 0.5);
    const k = kick(t, sc.T.crashed, 0.6);
    f.shake += 14 * k; f.ca += 0.02 * k; f.flash += 0.12 * k; f.flashCol = [1, 0.1, 0.15];
  },
  sfx(sc, S) { S('whoosh', sc.T.at - 0.3); S('glitch', sc.T.crashed); S('sample', sc.T.crashed, { name: 'lowFrequency_explosion' }); S('sample', sc.T.dollar, { name: 'select' }); S('type', sc.T.million - 0.4, { dur: 0.9 }); S('stamp', sc.T.rials); },
  review: (sc) => [sc.T.crashed + 0.4, sc.T.rials + 0.4],
  draw(c, sc, t) {
    const T = sc.T, out = fadeOut(t, T.end - 0.1, 0.25);
    c.save(); c.globalAlpha *= out;
    kicker(c, "IRAN'S CURRENCY", W / 2, 300, t, T.at + 0.2, C.red);
    // crash chart
    const pk = prog(t, T.at + 0.1, T.at + 0.5, ease.outQuint);
    panel(c, 90, 360, 900, 420, pk, { accent: C.red });
    if (pk > 0) {
      c.save(); c.globalAlpha *= pk;
      const x0 = 150, x1 = 930, y0 = 420, y1 = 730, pts = [];
      for (let i = 0; i <= 50; i++) {
        const u = i / 50, drop = u < 0.55 ? u * 0.25 : 0.14 + ease.in(clamp((u - 0.55) / 0.45)) * 0.86;
        pts.push({ x: lerp(x0, x1, u), y: lerp(y0 + 40, y1, drop) + noise1(u * 30, 2) * 16 });
      }
      const end = trace(c, pts, t, T.at + 0.2, T.crashed + 0.3, { color: C.red, w: 6, glow: C.red, glowR: 20, ease: ease.in });
      if (end) { c.beginPath(); c.arc(end.x, end.y, 11, 0, TAU); c.fillStyle = C.ink; c.fill(); }
      tx(c, 'VALUE OF THE RIAL', x0, 440, { size: 22, weight: 800, ls: 3, align: 'left', color: C.dim });
      if (t > T.crashed) {
        const s = lerp(1.8, 1, ease.outQuint(prog(t, T.crashed, T.crashed + 0.2)));
        c.save(); c.translate(690, 470); c.rotate(-0.07); c.scale(s, s); c.globalAlpha *= clamp((t - T.crashed) * 6);
        c.strokeStyle = C.red; c.lineWidth = 6; c.beginPath(); c.roundRect(-190, -48, 380, 96, 12); c.stroke();
        tx(c, 'RECORD LOW', 0, 4, { size: 56, face: 'Archivo Black', weight: 400, color: C.red });
        c.restore();
      }
      c.restore();
    }
    // $1 = 2,450,000 rials
    if (t >= T.dollar - 0.1) {
      const k = pop(t, T.dollar - 0.1, 0.35);
      c.save(); c.translate(W / 2, 900); c.scale(k, k);
      tx(c, '$1', -60, 0, { size: 130, face: 'Archivo Black', weight: 400, color: C.green, glow: 'rgba(40,255,150,0.5)' });
      tx(c, '=', 90, 0, { size: 110, face: 'Archivo Black', weight: 400, color: C.dim });
      c.restore();
      slotText(c, '2,450,000', W / 2, 1080, t, T.dollar + 0.25, { size: 150, lock: T.million - 0.15, per: 0.07, color: C.amber, glow: 'rgba(255,170,40,0.55)' });
      riseText(c, 'RIALS', W / 2, 1220, t, T.rials - 0.05, { size: 80, color: C.ink });
    }
    c.restore();
  },
};

MGKIT.scenes.wIraq = {
  cues: ['years', 'invasion', 'last', 'left', 'holiday'],
  cam: (sc) => [
    { at: sc.T.at - 0.4, dur: 1.3, lon: 43.6, lat: 33.6, dist: 1.85, cy: 1000, dim: 1 },
    { at: sc.T.last - 0.2, dur: 1.2, lon: 43.2, lat: 34.6, dist: 1.6, ease: ease.inOutSine },
    { at: sc.T.holiday - 0.3, dur: 1.4, lon: 44.0, lat: 33.0, dist: 1.75 },
  ],
  fx(f, sc, t) { f.hiW[0] = 0.5 * fadeOut(t, sc.T.at, 0.5); f.hiW[1] = prog(t, sc.T.at, sc.T.at + 0.6); f.zoom += 0.06 * kick(t, sc.T.holiday, 0.5); },
  sfx(sc, S) {
    S('whoosh', sc.T.at - 0.4); S('type', sc.T.years - 0.4, { dur: 0.8 }); S('slap', sc.T.years + 0.3);
    S('sample', sc.T.last, { name: 'thrusterFire', rate: 0.9 }); S('sample', sc.T.left + 0.1, { name: 'confirmation' });
    for (let i = 0; i < 5; i++) S('sample', sc.T.holiday - 0.3 + i * 0.22, { name: 'impactGlass_light', v: i, rate: 1.2 });
  },
  review: (sc) => [sc.T.years + 0.6, sc.T.left + 0.3, sc.T.holiday + 0.5],
  draw(c, sc, t) {
    const T = sc.T, out = fadeOut(t, T.end - 0.1, 0.25);
    c.save(); c.globalAlpha *= out;
    // 2003 -> 2026 timeline
    const tk = prog(t, T.at - 0.1, T.at + 0.3, ease.outQuint);
    if (tk > 0) {
      c.save(); c.globalAlpha *= tk;
      const x0 = 150, x1 = 930, y = 470, f = prog(t, T.at, T.years + 0.6, ease.inOut);
      c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(x0, y - 5, x1 - x0, 10);
      c.fillStyle = C.green; c.shadowColor = C.green; c.shadowBlur = 18; c.fillRect(x0, y - 5, (x1 - x0) * f, 10); c.shadowBlur = 0;
      for (let i = 0; i <= 23; i++) { const x = lerp(x0, x1, i / 23); c.fillStyle = i / 23 <= f ? C.ink : 'rgba(255,255,255,0.3)'; c.fillRect(x - 1.5, y + 14, 3, i % 5 ? 10 : 20); }
      tx(c, '2003', x0, y - 40, { size: 34, face: 'Archivo Black', weight: 400, align: 'left', color: C.dim });
      countText(c, 2003, 2026, x1, y - 40, t, T.at, T.years + 0.6, (v) => String(Math.round(v)), { size: 34, align: 'right', color: C.ink, early: true, ease: ease.inOut });
      c.restore();
      slotText(c, '23 YEARS', W / 2, 340, t, T.at, { size: 120, lock: T.years + 0.1, per: 0.06, color: C.ink, glow: 'rgba(40,255,150,0.45)' });
      if (t >= T.invasion) tx(c, 'SINCE THE US-LED INVASION', W / 2, 545, { size: 26, weight: 800, ls: 4, color: C.green, alpha: prog(t, T.invasion, T.invasion + 0.3) });
    }
    // last flight out of Erbil
    if (t >= T.last - 0.2) {
      callout(c, 44.0, 36.24, t, T.last - 0.2, 'ERBIL AIR BASE', 'LAST US TROOPS OUT · 30 SEP', { dx: -150, dy: -150, color: C.green, size: 40, out: T.holiday - 0.3 });
      const route = spline([[44.0, 36.24], [41.5, 37.6], [38, 39.5], [33, 42]], 10).map(([lo, la]) => gproj(lo, la, MG.cam, 0.004));
      const f = prog(t, T.left - 0.4, T.left + 1.4, ease.in);
      trace(c, route, t, T.left - 0.4, T.left + 1.4, { color: 'rgba(255,255,255,0.75)', w: 3, dash: [3, 12], ease: ease.in });
      if (f > 0 && f < 1) {
        const a = along(route, f), s = lerp(0.55, 1.1, f);
        c.save(); c.translate(a.x, a.y); c.rotate(a.a); c.shadowColor = '#fff'; c.shadowBlur = 20; ICON.plane(c, s, C.ink); c.restore();
      }
      if (t >= T.left) {
        const s = lerp(1.8, 1, ease.outQuint(prog(t, T.left + 0.1, T.left + 0.3)));
        c.save(); c.translate(W / 2, 1180); c.rotate(-0.05); c.scale(s, s); c.globalAlpha *= clamp((t - T.left - 0.1) * 6) * fadeOut(t, T.holiday - 0.3);
        c.beginPath(); c.roundRect(-230, -60, 460, 120, 14); c.fillStyle = C.green; c.shadowColor = C.green; c.shadowBlur = 40; c.fill(); c.shadowBlur = 0;
        tx(c, 'ALL OUT', 0, 5, { size: 84, face: 'Archivo Black', weight: 400, color: '#04120b' });
        c.restore();
      }
    }
    // four-day holiday: fireworks over Iraq + four calendar tiles
    if (t >= T.holiday - 0.35) {
      const cols = ['#ff3b3b', '#ffffff', '#2bff9a', '#ffcf3b'];
      for (let b = 0; b < 6; b++) {
        const tb = T.holiday - 0.3 + b * 0.22, age = t - tb;
        if (age < 0 || age > 1.6) continue;
        const ctr = gproj(41.5 + hash(b * 3) * 5.5, 31.5 + hash(b * 5 + 1) * 5.5);
        const r = rng(b * 97 + 5), col = cols[b % 4];
        c.save(); c.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 46; i++) {
          const ang = (i / 46) * TAU + r() * 0.2, sp = 160 + r() * 140, dr = 1 - Math.exp(-age * 3.2);
          const px = ctr.x + Math.cos(ang) * sp * dr, py = ctr.y + Math.sin(ang) * sp * dr + age * age * 90;
          const tail = 0.08, dr2 = 1 - Math.exp(-(age - tail) * 3.2);
          const qx = ctr.x + Math.cos(ang) * sp * Math.max(0, dr2), qy = ctr.y + Math.sin(ang) * sp * Math.max(0, dr2) + Math.max(0, age - tail) ** 2 * 90;
          c.globalAlpha = clamp(1.4 - age) * (0.6 + 0.4 * Math.sin(age * 30 + i));
          c.strokeStyle = col; c.lineWidth = 4; c.lineCap = 'round'; c.shadowColor = col; c.shadowBlur = 14;
          c.beginPath(); c.moveTo(qx, qy); c.lineTo(px, py); c.stroke();
        }
        c.restore();
      }
      const days = ['DAY 1', 'DAY 2', 'DAY 3', 'DAY 4'];
      days.forEach((d, i) => {
        const at = T.holiday - 0.15 + i * 0.12, k = pop(t, at, 0.3);
        if (k <= 0) return;
        const x = 180 + i * 240, y = 1180;
        c.save(); c.translate(x, y); c.scale(k, k);
        c.beginPath(); c.roundRect(-100, -80, 200, 160, 20); c.fillStyle = 'rgba(5,9,24,0.85)'; c.fill();
        c.strokeStyle = C.green; c.lineWidth = 3; c.stroke();
        c.fillStyle = C.green; c.beginPath(); c.roundRect(-100, -80, 200, 44, [20, 20, 0, 0]); c.fill();
        tx(c, d, 0, -57, { size: 22, weight: 800, ls: 3, color: '#05070f' });
        tx(c, 'OFF', 0, 22, { size: 54, face: 'Archivo Black', weight: 400, color: C.ink });
        c.restore();
      });
      riseText(c, 'NATIONAL HOLIDAY', W / 2, 1040, t, T.holiday + 0.1, { size: 54, color: C.ink, stagger: 0.012 });
    }
    c.restore();
  },
};

MGKIT.scenes.wRussia = {
  cues: ['growing', 'fourth', 'million', 'soldiers'],
  cam: (sc) => [
    { at: sc.T.at - 0.45, dur: 1.4, lon: 72, lat: 56, dist: 3.3, cy: 1060, roll: -6 },
    { at: sc.T.fourth, dur: 3.0, lon: 92, roll: 0, ease: ease.inOutSine },
  ],
  fx(f, sc, t) { f.hiW[1] = fadeOut(t, sc.T.at - 0.2, 0.5); f.hiW[2] = prog(t, sc.T.at, sc.T.at + 0.5) * (0.75 + 0.15 * Math.sin(t * 6)); f.zoom += 0.06 * kick(t, sc.T.fourth + 0.36, 0.4); f.shake += 8 * kick(t, sc.T.fourth + 0.36, 0.3); },
  sfx(sc, S) {
    S('whoosh', sc.T.at - 0.3, { gain: -20 }); S('slap', sc.T.at + 0.1);
    for (let i = 0; i < 4; i++) S(i === 3 ? 'stamp' : 'sample', sc.T.fourth - 0.1 + i * 0.12, i === 3 ? {} : { name: 'impactPlate_light', v: i });
    S('type', sc.T.million - 0.3, { dur: 0.8 }); S('slap', sc.T.soldiers);
  },
  review: (sc) => [sc.T.fourth + 0.6, sc.T.soldiers + 0.3],
  draw(c, sc, t) {
    const T = sc.T, out = fadeOut(t, T.end - 0.1, 0.25);
    c.save(); c.globalAlpha *= out;
    kicker(c, 'ARMY SIZE ORDERS IN 2026', W / 2, 300, t, T.at, C.red);
    riseText(c, "RUSSIA'S ARMY", W / 2, 390, t, T.at, { size: 100 });
    riseText(c, 'GROWING AGAIN', W / 2, 495, t, T.growing - 0.1, { size: 82, color: '#ff5a6e', glow: 'rgba(0,0,0,0.9)', glowR: 20 });
    // four orders this year
    const orders = [['MAR', '#1'], ['JUN', '#2'], ['JUL', '#3'], ['SEP', '#4']];
    orders.forEach(([m, n], i) => {
      const at = T.fourth - 0.1 + i * 0.12, k = i === 3 ? clamp((t - at) * 7) : pop(t, at, 0.28);
      if (k <= 0) return;
      const hot = i === 3, x = 180 + i * 240, y = 650;
      const s = hot ? lerp(1.9, 1, ease.outQuint(prog(t, at, at + 0.2))) : k;
      c.save(); c.translate(x, y); c.scale(s, s); c.rotate(hot ? -0.06 : 0); c.globalAlpha *= hot ? k : 1;
      c.beginPath(); c.roundRect(-100, -70, 200, 140, 16);
      c.fillStyle = hot ? C.red : 'rgba(5,9,24,0.8)'; if (hot) { c.shadowColor = C.red; c.shadowBlur = 40; } c.fill(); c.shadowBlur = 0;
      c.strokeStyle = hot ? '#ffd0d6' : 'rgba(255,80,100,0.6)'; c.lineWidth = 3; c.stroke();
      tx(c, n, 0, -18, { size: 54, face: 'Archivo Black', weight: 400, color: C.ink });
      tx(c, m, 0, 38, { size: 24, weight: 800, ls: 4, color: hot ? '#05070f' : C.dim });
      c.restore();
    });
    const pk = prog(t, T.million - 0.3, T.million + 0.1, ease.outQuint);
    panel(c, 90, 1030, 900, 300, pk, { accent: C.red });
    if (pk > 0) {
      slotText(c, '1,550,500', W / 2, 1150, t, T.million - 0.3, { size: 140, lock: T.million + 0.2, per: 0.06, color: C.ink, glow: 'rgba(255,40,70,0.6)' });
      riseText(c, 'ACTIVE-DUTY SOLDIERS', W / 2, 1265, t, T.soldiers - 0.1, { size: 44, color: '#ff8a9a', stagger: 0.01 });
    }
    c.restore();
  },
};

MGKIT.scenes.wOutro = {
  post: 3,
  cues: ['strait', 'fuel'],
  cam: (sc) => [
    { at: sc.T.at - 0.35, dur: 1.4, lon: STRAIT[0] + 0.1, lat: STRAIT[1] + 0.1, dist: 1.4, cy: 860, dim: 1 },
    { at: sc.T.fuel - 0.2, dur: 2.6, lon: 48, lat: 24, dist: 5.2, cy: 1060, ease: ease.inOut },
  ],
  fx(f, sc, t) {
    f.hiW[2] = fadeOut(t, sc.T.at - 0.2, 0.5);
    f.hiW[0] = 0.35 * prog(t, sc.T.at, sc.T.at + 0.6) * fadeOut(t, sc.T.fuel, 1.5);
    f.zoom += 0.2 * kick(t, sc.T.at - 0.3, 0.8) + 0.1 * kick(t, sc.T.fuel - 0.3, 0.8);
    if (t < sc.T.fuel) { const p = gproj(...STRAIT); f.zoomC = [p.x / W, 1 - p.y / H]; }
    f.pulse = { lon: STRAIT[0], lat: STRAIT[1], r: ((t - sc.T.strait) * 0.035) % 0.035, w: 0.0015, a: prog(t, sc.T.strait - 0.2, sc.T.strait + 0.2) * fadeOut(t, sc.T.fuel), col: [1, 0.12, 0.2] };
    const e = kick(t, END_HIT + 0.95, 0.8); f.flash += 0.35 * e; f.flashCol = [1, 0.55, 0.2]; f.zoom += 0.1 * e;
  },
  sfx(sc, S) { S('whooshDown', sc.T.at - 0.35); S('sample', sc.T.strait + 0.3, { name: 'forceField', gain: -24 }); S('sample', sc.T.fuel, { name: 'impactMetal_medium' }); S('whoosh', END_HIT + 0.7, { gain: -18 }); S('slap', END_HIT + 1.0); },
  review: (sc) => [sc.T.strait + 0.3, sc.T.fuel + 0.6, END_HIT + 2.0],
  draw(c, sc, t) {
    const T = sc.T;
    drawLane(c, t, 0, prog(t, T.at, T.at + 0.5) * fadeOut(t, T.fuel - 0.2));
    if (t < T.fuel) {
      const k = fadeOut(t, T.fuel - 0.3);
      c.save(); c.globalAlpha *= k;
      kicker(c, 'WATCH THIS SPACE', W / 2, 300, t, T.at, C.amber);
      riseText(c, 'ONE TINY STRAIT', W / 2, 400, t, T.strait - 0.3, { size: 92, color: C.amber, glow: 'rgba(255,140,30,0.5)' });
      c.restore();
    }
    // ...ends up in your fuel tank
    if (t >= T.fuel - 0.15) {
      const k = pop(t, T.fuel - 0.15, 0.4), o = fadeOut(t, END_HIT + 0.75, 0.25);
      c.save(); c.globalAlpha *= o; c.translate(W / 2, 560); c.scale(k, k);
      for (let i = 0; i < 3; i++) { const ph = ((t - T.fuel) * 0.8 + i / 3) % 1; c.beginPath(); c.arc(0, 0, 120 + ph * 160, 0, TAU); c.strokeStyle = `rgba(255,140,40,${(1 - ph) * 0.6})`; c.lineWidth = 4; c.stroke(); }
      c.shadowColor = C.orange; c.shadowBlur = 40;
      ICON.pump(c, 1.3, C.ink);
      c.restore();
      riseText(c, 'YOUR FUEL TANK', W / 2, 820, t, T.fuel, { size: 96, color: C.ink, out: END_HIT + 0.75 });
    }
    // end card: loops back to the hook's framing
    if (t >= END_HIT + 0.95) {
      const e0 = END_HIT + 1.0;
      kicker(c, 'WORLD BRIEF', W / 2, 330, t, e0, C.cyan);
      riseText(c, 'THE WORLD', W / 2, 450, t, e0, { size: 150 });
      riseText(c, 'RIGHT NOW', W / 2, 610, t, e0 + 0.1, { size: 150, outline: C.orange, outlineW: 5 });
      pill(c, 'FOLLOW FOR NEXT WEEK', W / 2, 760, t, e0 + 0.45, { bg: C.orange, size: 30 });
    }
  },
};

// ---------- persistent HUD: live tag, date, story progress, camera coordinates

MGKIT.hud = (c, t) => {
  const k = prog(t, 0.1, 0.6, ease.outQuint) * (1 - prog(t, END_HIT - 0.2, END_HIT + 0.1));
  if (k <= 0) return;
  c.save(); c.globalAlpha *= k;
  const y = 170;
  const blink = 0.55 + 0.45 * Math.sin(t * 7);
  c.beginPath(); c.arc(104, y, 9, 0, TAU); c.fillStyle = `rgba(255,46,77,${blink})`; c.shadowColor = C.red; c.shadowBlur = 16; c.fill(); c.shadowBlur = 0;
  tx(c, 'LIVE', 124, y + 1, { size: 24, weight: 800, ls: 4, align: 'left', color: C.red });
  tx(c, 'WORLD BRIEF', 204, y + 1, { size: 24, weight: 800, ls: 4, align: 'left', color: C.ink });
  tx(c, new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase(), 976, y + 1, { size: 24, weight: 800, ls: 4, align: 'right', color: C.dim });
  // story progress (4 chapters)
  const ch = MG.scenes.filter((s) => s.type === 'wChapter');
  const x0 = 90, w = 900, gap = 10, sw = (w - gap * 3) / 4;
  ch.forEach((s, i) => {
    const nxt = ch[i + 1]?.T.at ?? MG.scenes.find((q) => q.type === 'wOutro')?.T.at ?? END_HIT;
    const f = prog(t, s.T.at, nxt, ease.lin);
    c.fillStyle = 'rgba(255,255,255,0.15)'; c.fillRect(x0 + i * (sw + gap), y + 32, sw, 6);
    c.fillStyle = C.ink; c.fillRect(x0 + i * (sw + gap), y + 32, sw * f, 6);
  });
  // camera readout
  const cam = MG.cam;
  const la = cam.lat, lo = ((cam.lon + 540) % 360) - 180;
  tx(c, `${Math.abs(la).toFixed(2)}°${la >= 0 ? 'N' : 'S'}  ${Math.abs(lo).toFixed(2)}°${lo >= 0 ? 'E' : 'W'}  ·  ALT ${Math.round((cam.dist - 1) * 6371).toLocaleString('en-US')} KM`,
    976, y + 64, { size: 18, weight: 600, ls: 3, align: 'right', color: 'rgba(160,185,230,0.6)' });
  c.restore();
};

// ---------- generic, data-driven scenes: a new episode needs only short.json (no code) ----------
//   wStory {at, place: {lon, lat, dist?, cy?}, moves?: [{at, lon?, lat?, dist?}], hi?: 0-3 (highlight set to glow),
//           color?: orange|amber|red|green|blue|cyan, kicker, title: "LINE" | ["LINE 1", "LINE 2"], titleAt?,
//           label?: {text, lon, lat, at?}, callout?: {lon, lat, label, sub?, at, dx?, dy?},
//           route?: {pts: [[lon, lat], ...], at, dur?, icon?: plane|ship}, pulse?: {lon, lat, at},
//           stats?: [{at, value: "2,450,000", label, prefix?, suffix?, style?: slot|count}],  (shown one after another)
//           stamp?: {text, at}}
//   wEnd   {at, line: "LINE" | ["LINE 1", "LINE 2"], lineAt?, place?: {lon, lat, dist?}}   closing line + end card
// Cue fields are narration phrases; highlights come from short.json "highlights": [["Brazil"], ["Yemen"], ...].

const ACC = { orange: C.orange, amber: C.amber, red: C.red, green: C.green, blue: '#5d9bff', cyan: C.cyan };
const lines = (v) => (Array.isArray(v) ? v : v ? [v] : []);
function storyPrep(sc) {
  if (sc._r) return sc._r;
  const c = (v, d) => (v == null ? d : cue(v));
  const r = { at: sc.T.at, titleAt: c(sc.titleAt, sc.T.at + 0.15) };
  r.moves = (sc.moves || []).map((m) => ({ ...m, at: cue(m.at) }));
  r.stats = (sc.stats || []).map((s) => ({ ...s, at: cue(s.at) }));
  r.stats.forEach((s, i) => { s.end = r.stats[i + 1]?.at; });
  if (sc.callout) r.callout = { ...sc.callout, at: cue(sc.callout.at) };
  if (sc.route) r.route = { ...sc.route, at: cue(sc.route.at) };
  if (sc.pulse) r.pulse = { ...sc.pulse, at: cue(sc.pulse.at) };
  if (sc.stamp) r.stamp = { ...sc.stamp, at: cue(sc.stamp.at) };
  if (sc.label) r.label = { ...sc.label, at: c(sc.label.at, r.titleAt + 0.3) };
  return (sc._r = r);
}
function fmtLike(v, ref) {  // format v like the reference string: decimals and thousands separators
  const dec = (ref.split('.')[1] || '').replace(/\D/g, '').length;
  return v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: /,/.test(ref) || v >= 10000 });
}

MGKIT.scenes.wStory = {
  cam(sc) {
    const r = storyPrep(sc), p = sc.place || {};
    return [{ at: r.at - 0.4, dur: 1.3, lon: p.lon, lat: p.lat, dist: p.dist ?? 2.2, cy: p.cy ?? 980, dim: 1, roll: 0 },
      ...r.moves.map((m) => ({ at: m.at - 0.2, dur: m.dur ?? 1.0, ...(m.lon != null && { lon: m.lon }), ...(m.lat != null && { lat: m.lat }), ...(m.dist != null && { dist: m.dist }) }))];
  },
  fx(f, sc, t) {
    const r = storyPrep(sc);
    if (sc.hi != null) f.hiW[sc.hi] = Math.max(f.hiW[sc.hi], prog(t, r.at, r.at + 0.6) * fadeOut(t, sc.T.end, 0.5));
    f.zoom += 0.14 * kick(t, r.at - 0.3, 0.8);
    if (r.pulse) f.pulse = { lon: r.pulse.lon, lat: r.pulse.lat, r: ((t - r.pulse.at) * 0.04) % 0.04, w: 0.002, a: prog(t, r.pulse.at, r.pulse.at + 0.3) * fadeOut(t, sc.T.end, 0.3), col: [1, 0.5, 0.1] };
    if (r.stamp) { const k = kick(t, r.stamp.at, 0.5); f.shake += 14 * k; f.ca += 0.012 * k; }
  },
  sfx(sc, S) {
    const r = storyPrep(sc);
    S('whoosh', r.at - 0.4, { gain: -18 }); S('slap', r.titleAt);
    r.stats.forEach((s) => S('type', s.at - 0.1, { dur: 0.7 }));
    if (r.stamp) { S('stamp', r.stamp.at); S('boom', r.stamp.at); }
    if (r.callout) S('sample', r.callout.at, { name: 'select' });
    if (r.route) S('sample', r.route.at, { name: r.route.icon === 'plane' ? 'thrusterFire' : 'spaceEngineLow', rate: 0.9 });
  },
  review: (sc) => { const r = storyPrep(sc); return [r.titleAt + 0.8, ...r.stats.map((s) => s.at + 0.9), ...(r.stamp ? [r.stamp.at + 0.3] : [])]; },
  draw(c, sc, t) {
    const r = storyPrep(sc), acc = ACC[sc.color] || C.orange, out = fadeOut(t, sc.T.end - 0.1, 0.25);
    c.save(); c.globalAlpha *= out;
    if (sc.kicker) kicker(c, String(sc.kicker).toUpperCase(), W / 2, 300, t, r.at, acc);
    lines(sc.title).forEach((ln, i) => riseText(c, String(ln).toUpperCase(), W / 2, 390 + i * 105, t, r.titleAt + i * 0.12,
      { size: i ? 82 : 100, color: i ? acc : C.ink, glow: i ? 'rgba(0,0,0,0.85)' : null, glowR: 18, stagger: 0.015, maxW: 960 }));
    if (r.label && t >= r.label.at) {
      const p = gproj(r.label.lon, r.label.lat);
      c.save(); c.globalAlpha *= p.vis;
      const lt = String(r.label.text).toUpperCase(), lw = Math.min(700, measure(c, lt, { size: 96, face: 'Archivo Black', weight: 400 }));
      riseText(c, lt, clamp(p.x, 60 + lw / 2, W - 60 - lw / 2), clamp(p.y, 600, 980), t, r.label.at, { size: 96, color: C.ink, glow: 'rgba(0,0,0,0.9)', glowR: 24, maxW: 700 });
      c.restore();
    }
    if (r.callout) callout(c, r.callout.lon, r.callout.lat, t, r.callout.at, String(r.callout.label).toUpperCase(), r.callout.sub ? String(r.callout.sub).toUpperCase() : '',
      { dx: r.callout.dx ?? 160, dy: r.callout.dy ?? -140, color: acc, size: 40 });
    if (r.route && t >= r.route.at) {
      const pts = spline(r.route.pts, 10).map(([lo, la]) => gproj(lo, la, MG.cam, 0.003)), d = r.route.dur ?? 1.6;
      trace(c, pts, t, r.route.at, r.route.at + d, { color: 'rgba(255,255,255,0.8)', w: 3.5, dash: [3, 12], glow: acc });
      const f = prog(t, r.route.at, r.route.at + d, ease.inOut);
      if (f > 0 && f < 1) {
        const a = along(pts, f);
        c.save(); c.translate(a.x, a.y); c.rotate(a.a); c.shadowColor = acc; c.shadowBlur = 20;
        (r.route.icon === 'plane' ? ICON.plane : ICON.tanker)(c, r.route.icon === 'plane' ? 0.9 : 1.6, C.ink); c.restore();
      }
    }
    // stats panel: one big number at a time
    const st = r.stats.filter((s) => t >= s.at - 0.25);
    if (st.length) {
      const pk = prog(t, r.stats[0].at - 0.25, r.stats[0].at + 0.1, ease.outQuint);
      panel(c, 90, 1030, 900, 300, pk, { accent: acc });
      r.stats.forEach((s) => {
        const vis = prog(t, s.at - 0.2, s.at, ease.out) * (s.end ? fadeOut(t, s.end - 0.25, 0.2) : 1);
        if (vis <= 0) return;
        c.save(); c.globalAlpha *= vis;
        const val = String(s.value), pre = s.prefix || '', suf = s.suffix || '';
        const size = Math.min(150, 1500 / Math.max(4, (pre + val + suf).length));
        if (s.style === 'count') {
          const num = parseFloat(val.replace(/,/g, '')) || 0;
          countText(c, 0, num, W / 2, 1150, t, s.at, s.at + 0.9, (v) => pre + fmtLike(v, val) + suf, { size, color: C.ink, glow: 'rgba(0,0,0,0.6)' });
        } else slotText(c, pre + val + suf, W / 2, 1150, t, s.at - 0.1, { size, lock: s.at + 0.35, per: 0.05, color: C.ink, glow: 'rgba(0,0,0,0.6)' });
        if (s.label) riseText(c, String(s.label).toUpperCase(), W / 2, 1265, t, s.at + 0.2, { size: 42, color: acc, stagger: 0.01, maxW: 840 });
        c.restore();
      });
    }
    if (r.stamp && t >= r.stamp.at) {
      const s = lerp(2, 1, ease.outQuint(prog(t, r.stamp.at, r.stamp.at + 0.18))), txt = String(r.stamp.text).toUpperCase();
      const w = measure(c, txt, { size: 100, face: 'Archivo Black', weight: 400 }) + 90;
      c.save(); c.globalAlpha *= clamp((t - r.stamp.at) * 8); c.translate(W / 2, 660); c.rotate(-0.06); c.scale(s, s);
      const k = Math.min(1, 900 / w); c.scale(k, k);
      c.lineWidth = 9; c.strokeStyle = acc; c.shadowColor = acc; c.shadowBlur = 30; c.beginPath(); c.roundRect(-w / 2, -80, w, 160, 16); c.stroke(); c.shadowBlur = 0;
      tx(c, txt, 0, 6, { size: 100, face: 'Archivo Black', weight: 400, color: acc, glow: 'rgba(0,0,0,0.6)' });
      c.restore();
    }
    c.restore();
  },
};

MGKIT.scenes.wEnd = {
  post: 3,
  cam: (sc) => [{ at: sc.T.at - 0.3, dur: 1.4, lon: sc.place?.lon ?? 30, lat: sc.place?.lat ?? 20, dist: sc.place?.dist ?? 2.6, cy: 1000, dim: 1 },
    { at: END_HIT + 0.2, dur: 2.2, lon: 30, lat: 22, dist: 5.2, cy: 1060, ease: ease.inOut }],
  fx(f, sc, t) { f.zoom += 0.16 * kick(t, sc.T.at - 0.3, 0.8); const e = kick(t, END_HIT + 0.95, 0.8); f.flash += 0.35 * e; f.flashCol = [1, 0.55, 0.2]; f.zoom += 0.1 * e; },
  sfx(sc, S) { S('whooshDown', sc.T.at - 0.3); S('whoosh', END_HIT + 0.7, { gain: -18 }); S('slap', END_HIT + 1.0); },
  review: (sc) => [sc.T.at + 1.2, END_HIT + 2.0],
  draw(c, sc, t) {
    const at = sc.lineAt ? cue(sc.lineAt) : sc.T.at + 0.1;
    c.save(); c.globalAlpha *= fadeOut(t, END_HIT + 0.75, 0.25);
    lines(sc.line).forEach((ln, i) => riseText(c, String(ln).toUpperCase(), W / 2, 420 + i * 110, t, at + i * 0.3,
      { size: 92, color: i ? C.amber : C.ink, glow: 'rgba(0,0,0,0.85)', glowR: 20, stagger: 0.015, out: END_HIT + 0.75, maxW: 960 }));
    c.restore();
    if (t >= END_HIT + 0.95) {
      const e0 = END_HIT + 1.0;
      kicker(c, 'WORLD BRIEF', W / 2, 330, t, e0, C.cyan);
      riseText(c, 'THE WORLD', W / 2, 450, t, e0, { size: 150 });
      riseText(c, 'RIGHT NOW', W / 2, 610, t, e0 + 0.1, { size: 150, outline: C.orange, outlineW: 5 });
      pill(c, 'FOLLOW FOR NEXT WEEK', W / 2, 760, t, e0 + 0.45, { bg: C.orange, size: 30 });
    }
  },
};
