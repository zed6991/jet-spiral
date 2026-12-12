// Stickman explainer test style: thick black stick figures on white, one gag per narration beat, punch-in cuts,
// comic bursts, bold outlined captions. Figures are forward-kinematics rigs (world-space limb angles, 0 = hanging down).
'use strict';

PROTO.fonts.push("400 60px 'Caveat Brush'");
const K = '#111', YELLOW = '#ffd23f', ICEB = '#bfe6ff', ICED = '#7cc4f2';
const LEN = { torso: 120, head: 38, ua: 62, fa: 58, th: 74, sh: 72 };
const ICE_Y = 1330;

// ---------------------------------------------------------------- rig

const dn = (a) => [Math.sin(a), Math.cos(a)];
function boot(ctx, f, a) {
  ctx.save(); ctx.translate(f[0], f[1]); ctx.rotate(-a);
  ctx.fillStyle = K; ctx.beginPath(); ctx.roundRect(-12, -16, 44, 22, 6); ctx.fill();
  ctx.strokeStyle = '#8b97a8'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-16, 14); ctx.lineTo(38, 14); ctx.quadraticCurveTo(48, 14, 46, 4); ctx.stroke();
  ctx.restore();
}
function face(ctx, hc, ang, kind, look) {
  ctx.save(); ctx.translate(hc[0], hc[1]); ctx.rotate(ang); ctx.fillStyle = K; ctx.strokeStyle = K; ctx.lineWidth = 5; ctx.lineCap = 'round';
  const ex = look * 10;
  if (kind === 'shock') {
    [-13, 13].forEach((x) => { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + x, -6, 10, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = K; ctx.beginPath(); ctx.arc(ex + x + look * 2, -6, 4, 0, TAU); ctx.fill(); });
    ctx.beginPath(); ctx.ellipse(ex, 18, 8, 10, 0, 0, TAU); ctx.fill();
  } else if (kind === 'squish') {
    [[-1, -14], [1, 14]].forEach(([s, x]) => { ctx.beginPath(); ctx.moveTo(ex + x - 6 * s, -12); ctx.lineTo(ex + x + 6 * s, -6); ctx.lineTo(ex + x - 6 * s, 0); ctx.stroke(); });
    ctx.beginPath(); for (let i = 0; i <= 4; i++) ctx.lineTo(ex - 14 + i * 7, 18 + (i % 2 ? -4 : 4)); ctx.stroke();
  } else {
    [-12, 12].forEach((x) => { ctx.beginPath(); ctx.arc(ex + x, -6, 5, 0, TAU); ctx.fill(); });
    ctx.beginPath();
    if (kind === 'confused') { ctx.moveTo(ex - 10, 16); ctx.lineTo(ex + 12, 12); ctx.moveTo(ex + 4, -20); ctx.lineTo(ex + 20, -24); }
    else if (kind === 'worried') { ctx.arc(ex, 22, 10, Math.PI * 1.15, Math.PI * 1.85); }
    else ctx.arc(ex, 8, 13, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }
  ctx.restore();
}
// p: { x, y (hip), tor, hd, la1, la2, ra1, ra2, ll1, ll2, rl1, rl2, face, look, sx, sy, gy } -> head centre (world)
function stick(ctx, p, o = {}) {
  ctx.save();
  const gy = p.gy ?? p.y; ctx.translate(p.x, gy); ctx.scale(p.sx ?? 1, p.sy ?? 1); ctx.translate(0, p.y - gy);
  ctx.strokeStyle = K; ctx.lineWidth = 13; ctx.lineCap = ctx.lineJoin = 'round';
  const limb = (from, a1, a2, l1, l2) => {
    const d1 = dn(a1), k = [from[0] + d1[0] * l1, from[1] + d1[1] * l1], d2 = dn(a1 + a2), e = [k[0] + d2[0] * l2, k[1] + d2[1] * l2];
    ctx.beginPath(); ctx.moveTo(from[0], from[1]); ctx.lineTo(k[0], k[1]); ctx.lineTo(e[0], e[1]); ctx.stroke(); return e;
  };
  const neck = [Math.sin(p.tor) * LEN.torso, -Math.cos(p.tor) * LEN.torso];
  const lf = limb([0, 0], p.ll1, p.ll2 || 0, LEN.th, LEN.sh), rf = limb([0, 0], p.rl1, p.rl2 || 0, LEN.th, LEN.sh);
  if (o.skates) { boot(ctx, lf, p.ll1 + (p.ll2 || 0)); boot(ctx, rf, p.rl1 + (p.rl2 || 0)); }
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(neck[0], neck[1]); ctx.stroke();
  const sh = [neck[0] * 0.86, neck[1] * 0.86];
  const lh = limb(sh, p.la1, p.la2 || 0, LEN.ua, LEN.fa), rh = limb(sh, p.ra1, p.ra2 || 0, LEN.ua, LEN.fa);
  const ha = p.tor + (p.hd || 0), hc = [neck[0] + Math.sin(ha) * (LEN.head + 4), neck[1] - Math.cos(ha) * (LEN.head + 4)];
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hc[0], hc[1], LEN.head, 0, TAU); ctx.fill(); ctx.stroke();
  face(ctx, hc, ha, p.face || 'smile', p.look ?? 1);
  if (o.glasses) { ctx.lineWidth = 4; [-12, 12].forEach((x) => { ctx.beginPath(); ctx.arc(hc[0] + x - 4, hc[1] - 6, 11, 0, TAU); ctx.stroke(); }); }
  if (o.pointer) { ctx.strokeStyle = '#8a5a3b'; ctx.lineWidth = 7; const d = dn(p.ra1 + (p.ra2 || 0)); ctx.beginPath(); ctx.moveTo(rh[0], rh[1]); ctx.lineTo(rh[0] + d[0] * 170, rh[1] + d[1] * 170); ctx.stroke(); }
  ctx.restore();
  const s = (q) => [p.x + q[0] * (p.sx ?? 1), gy + (p.y - gy + q[1]) * (p.sy ?? 1)];
  return { head: s(hc), lf: s(lf), rf: s(rf), lh: s(lh), rh: s(rh) };
}

// ---------------------------------------------------------------- props + fx

function ice(ctx, y = ICE_Y) {
  ctx.fillStyle = ICEB; ctx.fillRect(-400, y, W + 800, 900);
  ctx.strokeStyle = K; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-400, y); ctx.lineTo(W + 400, y); ctx.stroke();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  [[120, 60, 140], [520, 110, 90], [760, 40, 160], [300, 170, 70]].forEach(([x, dy, w]) => { ctx.beginPath(); ctx.moveTo(x, y + dy); ctx.lineTo(x + w, y + dy - 14); ctx.stroke(); });
}
function burst(ctx, x, y, r, word, k, color = YELLOW) {
  if (k <= 0) return;
  const s = spring(k, 0, 3, 0.45) || 0.001;
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.12); ctx.scale(s, s);
  ctx.beginPath(); for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, rr = i % 2 ? r * 0.62 : r * (0.95 + hash(i) * 0.15); ctx.lineTo(Math.cos(a) * rr * 1.3, Math.sin(a) * rr); }
  ctx.closePath(); ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = K; ctx.lineWidth = 7; ctx.stroke();
  ctx.font = `400 ${r * 0.48}px 'Archivo Black'`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = K; ctx.fillText(word, 0, 4);
  ctx.restore();
}
function popText(ctx, s, x, y, k, size = 90, color = K, font = 'Archivo Black', rot = 0) {
  if (k <= 0) return;
  const a = spring(k, 0, 3, 0.5);
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(a, a); ctx.font = `400 ${size}px '${font}'`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = color; ctx.fillText(s, 0, 0); ctx.restore();
}
function star(ctx, x, y, r, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  ctx.closePath(); ctx.fillStyle = YELLOW; ctx.fill(); ctx.strokeStyle = K; ctx.lineWidth = 4; ctx.stroke(); ctx.restore();
}
function speedLines(ctx, x, y, n, len, k) {
  ctx.save(); ctx.strokeStyle = '#9aa3ad'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.globalAlpha = k;
  for (let i = 0; i < n; i++) { const yy = y + (i - n / 2) * 26, l = len * (0.6 + hash(i * 7) * 0.4); ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x - l, yy); ctx.stroke(); }
  ctx.restore();
}

// ---------------------------------------------------------------- scenes (absolute t)

let T1 = 1.31, T2 = 2.62, T3 = 3.9, TW = 4.1, TS = 4.5, TSLIP = 0.62;

function sceneSlip(ctx, t) {
  ice(ctx);
  let p;
  if (t < TSLIP) {
    const ph = t * TAU * 2.4, w = Math.sin(ph);
    p = { x: 160 + t * 520, y: ICE_Y - 150 - Math.abs(Math.cos(ph)) * 8, tor: 0.08, hd: 0, ll1: 0.5 * w, ll2: -0.25, rl1: -0.5 * w, rl2: -0.25,
      la1: -0.55 * w, la2: 0.6, ra1: 0.55 * w, ra2: 0.6, face: 'smile', look: 1 };
  } else {
    const air = prog(t, TSLIP, TSLIP + 0.24, ease.out), fall = prog(t, TSLIP + 0.24, TSLIP + 0.44, ease.in), land = t - (TSLIP + 0.44);
    const y = t < TSLIP + 0.24 ? ICE_Y - 150 - 150 * air : lerp(ICE_Y - 300, ICE_Y - 14, fall);
    const bounce = land > 0 ? Math.abs(Math.sin(land * 16)) * Math.exp(-land * 9) * 40 : 0;
    const fl = land > 0 ? 0 : 1;
    p = { x: 160 + TSLIP * 520 + 170 * ease.out(prog(t, TSLIP, TSLIP + 0.5)), y: y - bounce, tor: lerp(0.08, -1.55, ease.out(prog(t, TSLIP, TSLIP + 0.38))), hd: land > 0 ? 0.25 : 0,
      ll1: lerp(0, 1.75, ease.out(prog(t, TSLIP, TSLIP + 0.2))) - (land > 0 ? 0.2 : 0), ll2: 0, rl1: lerp(0, 1.4, ease.out(prog(t, TSLIP, TSLIP + 0.25))) - (land > 0 ? 0.05 : 0), rl2: 0,
      la1: fl ? 2.6 + Math.sin(t * 34) * 0.7 : 2.9, la2: fl ? 0.4 : 0.1, ra1: fl ? -2.2 + Math.sin(t * 34 + 2) * 0.7 : -1.9, ra2: 0.2, face: 'shock', look: 1 };
    if (land < 0) speedLines(ctx, p.x - 60, p.y, 4, 160, 1 - fall);
  }
  const j = stick(ctx, p, { skates: true });
  if (t > TSLIP && t < TSLIP + 0.3) popText(ctx, '!', j.head[0] + 70, j.head[1] - 80, t - TSLIP, 130, '#e8402a');
  const land = t - (TSLIP + 0.44);
  if (land > 0) {
    burst(ctx, j.head[0] - 30, j.head[1] - 170, 120, 'BONK!', land);
    for (let i = 0; i < 3; i++) { const a = land * 7 + (i * TAU) / 3; star(ctx, j.head[0] + Math.cos(a) * 70, j.head[1] - 60 + Math.sin(a) * 22, 18, a); }
  }
}

function sceneMelt(ctx, t) {
  ice(ctx);
  const T_M = cue('melts'), g = ease.out(prog(t, T_M - 0.05, T_M + 0.9));
  // puddle under the skates
  ctx.fillStyle = ICED; ctx.beginPath(); ctx.ellipse(610, ICE_Y + 8, 40 + 130 * g, 10 + 22 * g, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#4aa3df'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(610, ICE_Y + 8, 40 + 130 * g, 10 + 22 * g, 0, 0, TAU); ctx.stroke();
  const bob = Math.sin(t * 5) * 0.04;
  const j = stick(ctx, { x: 420, y: ICE_Y - 26, tor: 0.2 + bob, hd: 0.45, ll1: 1.52, ll2: 0, rl1: 1.42, rl2: 0.05,
    la1: -0.5, la2: 0.2, ra1: 0.9 + Math.sin(t * 8) * 0.15, ra2: -1.6, face: 'confused', look: 1 }, { skates: true });
  // drips
  for (let i = 0; i < 3; i++) {
    const u = ((t - T_M) * 1.6 + i / 3) % 1; if (t < T_M) break;
    ctx.fillStyle = '#4aa3df'; ctx.beginPath(); const x = 560 + i * 45, y = ICE_Y - 30 + u * 40; ctx.ellipse(x, y, 7, 10, 0, 0, TAU); ctx.fill();
  }
  popText(ctx, '?', j.head[0] + 40, j.head[1] - 100, t - (T_M + 0.05), 120, K);
  popText(ctx, '?', j.head[0] + 110, j.head[1] - 150, t - (T_M + 0.45), 90, '#e8402a');
  // hand-written label + arrow
  const lk = t - cue('under');
  if (lk > 0) {
    popText(ctx, 'melting??', 560, ICE_Y + 175, lk, 80, '#1f6fd1', 'Caveat Brush', -0.08);
    ctx.save(); ctx.globalAlpha = clamp(lk * 4); ctx.strokeStyle = '#1f6fd1'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(610, ICE_Y + 130); ctx.quadraticCurveTo(630, ICE_Y + 90, 625, ICE_Y + 42); ctx.moveTo(605, ICE_Y + 62); ctx.lineTo(625, ICE_Y + 42); ctx.lineTo(648, ICE_Y + 62); ctx.stroke(); ctx.restore();
  }
}

function sceneClass(ctx, t) {
  ctx.fillStyle = '#f4efe6'; ctx.fillRect(-400, -400, W + 800, H + 800);
  ctx.fillStyle = '#d9cfbf'; ctx.fillRect(-400, 1340, W + 800, 900);
  // chalkboard
  ctx.fillStyle = '#8a5a3b'; ctx.fillRect(90, 470, 700, 470); ctx.fillStyle = '#2f5d50'; ctx.fillRect(112, 492, 656, 426);
  const write = (s, x, y, t0, dur) => {
    const k = prog(t, t0, t0 + dur); if (k <= 0) return;
    ctx.save(); ctx.font = "400 92px 'Caveat Brush'"; const w = ctx.measureText(s).width;
    ctx.beginPath(); ctx.rect(x, y - 90, w * k + 4, 120); ctx.clip(); ctx.fillStyle = '#f5f5ee'; ctx.fillText(s, x, y); ctx.restore();
  };
  ctx.textAlign = 'left';
  write('PRESSURE', 150, 610, T2 + 0.1, 0.4);
  write('→ MELTS ICE', 150, 740, T2 + 0.45, 0.45);
  write('→ SLIPPY!', 150, 870, T2 + 0.85, 0.35);
  // teacher, tapping the board
  const tap = Math.max(0, Math.sin((t - T2) * 14)) * 0.12;
  stick(ctx, { x: 900, y: 1190, tor: -0.08, hd: -0.1, ll1: 0.12, rl1: -0.12, la1: 0.25, la2: -0.3, ra1: -2.15 - tap, ra2: -0.15, face: 'smile', look: -1 }, { glasses: true, pointer: true });
  // students nod on "all" and "taught"
  const nod = (Math.exp(-Math.pow((t - cue('all')) * 9, 2)) + Math.exp(-Math.pow((t - cue('taught')) * 9, 2))) * 0.35;
  [[200, 0], [520, 1], [840, 2]].forEach(([x, i]) => {
    stick(ctx, { x, y: 1600, tor: 0, hd: nod * (1 - i * 0.1) + Math.sin(t * 3 + i) * 0.03, ll1: 0.3, rl1: -0.3, la1: 0.6, la2: -1.2, ra1: -0.6, ra2: 1.2, face: 'smile', look: -0.6 });
    ctx.fillStyle = '#b0703f'; ctx.fillRect(x - 130, 1560, 260, 30); ctx.fillStyle = '#8a5a3b'; ctx.fillRect(x - 130, 1590, 260, 200);
  });
}

function sceneSqueeze(ctx, t) {
  ice(ctx);
  const fall = prog(t, TW, TS, ease.in), hit = t - TS;
  const squash = hit > 0 ? 0.36 : 0, wob = hit > 0 ? Math.sin(hit * 30) * Math.exp(-hit * 7) * 0.08 : 0;
  const sy = 1 - squash + wob, sx = 1 + squash * 0.55 - wob;
  const p = { x: 540, y: ICE_Y - 150, gy: ICE_Y, sx, sy, tor: 0, hd: hit > 0 ? 0 : -0.35 * prog(t, TW, TW + 0.2), ll1: 0.22, rl1: -0.22,
    la1: hit > 0 ? 2.0 : 0.5, la2: hit > 0 ? 0.6 : 0.2, ra1: hit > 0 ? -2.0 : -0.5, ra2: hit > 0 ? -0.6 : -0.2,
    face: hit > 0 ? 'squish' : t > TW ? 'worried' : 'smile', look: 0 };
  // squeeze arrows into the ice under the blades
  if (hit > 0) {
    const k = clamp(hit * 3);
    ctx.save(); ctx.strokeStyle = '#1f6fd1'; ctx.fillStyle = '#1f6fd1'; ctx.lineWidth = 8; ctx.globalAlpha = k;
    [430, 650].forEach((x) => { ctx.beginPath(); ctx.moveTo(x, ICE_Y + 30); ctx.lineTo(x, ICE_Y + 130); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - 20, ICE_Y + 115); ctx.lineTo(x, ICE_Y + 150); ctx.lineTo(x + 20, ICE_Y + 115); ctx.fill(); });
    ctx.strokeStyle = K; ctx.lineWidth = 5;
    [[540, 0], [470, 1], [610, 2]].forEach(([x, i]) => { ctx.beginPath(); ctx.moveTo(x, ICE_Y + 4); ctx.lineTo(x - 20 + i * 12, ICE_Y + 40); ctx.lineTo(x + 6, ICE_Y + 70); ctx.stroke(); });
    ctx.restore();
  }
  const j = stick(ctx, p, { skates: true });
  // the weight
  const wy = hit > 0 ? j.head[1] - LEN.head * sy - 6 : lerp(-300, ICE_Y - 150 - LEN.torso - 2 * LEN.head - 10, fall);
  ctx.save(); ctx.translate(540, wy);
  ctx.fillStyle = K; ctx.strokeStyle = K; ctx.lineWidth = 16;
  ctx.beginPath(); ctx.arc(0, -210, 52, Math.PI, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-120, 0); ctx.lineTo(120, 0); ctx.lineTo(95, -190); ctx.lineTo(-95, -190); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = "400 64px 'Archivo Black'"; ctx.textAlign = 'center'; ctx.fillText('70KG', 0, -70);
  ctx.restore();
  if (hit > 0) burst(ctx, 270, ICE_Y - 170, 90, 'SQUISH!', hit, '#7ee0a3');
}

// ---------------------------------------------------------------- frame

function caption(ctx, t) {
  const ch = SCN.chunks.find((c) => t >= c.s - 0.06 && t < c.e + 0.12); if (!ch) return;
  ctx.save(); ctx.font = "400 92px 'Archivo Black'"; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const toks = ch.words.map((w) => w.w.replace(/["“”]/g, '').toUpperCase()), ws = toks.map((q) => ctx.measureText(q).width), sp = 40;
  const tot = ws.reduce((a, b) => a + b, 0) + sp * (toks.length - 1), k = Math.min(1, 960 / tot);
  ctx.translate(W / 2, 1660); ctx.scale(k, k);
  let x = -tot / 2;
  toks.forEach((q, i) => {
    const w = ch.words[i], a = spring(t, w.s - 0.06, 4, 0.5), now = t >= w.s - 0.03 && t < (ch.words[i + 1]?.s ?? ch.e);
    if (a > 0) {
      ctx.save(); ctx.translate(x + ws[i] / 2, 0); ctx.scale(a, a); ctx.rotate(now ? -0.04 : 0);
      ctx.strokeStyle = K; ctx.lineWidth = 18; ctx.strokeText(q, -ws[i] / 2, 0);
      ctx.fillStyle = now ? YELLOW : '#fff'; ctx.fillText(q, -ws[i] / 2, 0); ctx.restore();
    }
    x += ws[i] + sp;
  });
  ctx.restore();
}

PROTO.init = async () => { T1 = cue('it#1') - 0.02; TSLIP = cue('slippery') - 0.03; T2 = cue("that's") - 0.1; T3 = cue('your weight') - 0.1; TW = cue('weight'); TS = cue('squeezes'); };
PROTO.draw = (ctx, t) => {
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
  const scenes = [[0, sceneSlip, 1.35, 560, 1180], [T1, sceneMelt, 1.7, 540, 1250], [T2, sceneClass, 1.1, 540, 1020], [T3, sceneSqueeze, 1.35, 540, 1160]];
  let i = scenes.length - 1; while (i > 0 && t < scenes[i][0]) i--;
  const [t0, fn, z, cx, cy] = scenes[i];
  const punch = 1 + 0.08 * (1 - ease.out(prog(t, t0, t0 + 0.25)));
  const dts = [t - (TSLIP + 0.44), t - TS].filter((d) => d > 0 && d < 0.25), shake = dts.length ? (1 - dts[0] / 0.25) * 18 : 0;
  ctx.save();
  ctx.translate(W / 2 + (hash((t * 60) | 0) - 0.5) * shake, 980 + (hash(((t * 60) | 0) + 9) - 0.5) * shake); ctx.scale(z * punch, z * punch); ctx.translate(-cx, -cy);
  fn(ctx, t);
  ctx.restore();
  // title bar
  ctx.save(); ctx.fillStyle = YELLOW; ctx.strokeStyle = K; ctx.lineWidth = 8; ctx.beginPath(); ctx.roundRect(70, 150, 940, 150, 24); ctx.fill(); ctx.stroke();
  ctx.font = "400 66px 'Archivo Black'"; ctx.fillStyle = K; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('WHY IS ICE SLIPPERY?', 540, 228); ctx.restore();
  caption(ctx, t);
};
