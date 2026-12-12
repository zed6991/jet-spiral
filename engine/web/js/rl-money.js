// Real kit: "How Banks Create Money" (shorts/bank-money, 16:9 long-form). Photoreal gold coin stacks in a black studio
// (reeded, embossed coins, mirror floor) used as a living chart, with documentary overlays (cards, ledger, stamps).
'use strict';
RLKIT.accent = '#ffcf5c';
RLKIT.spp = 8;
RLKIT.expo = 1.05;
RLKIT.look = { bloom: 0.4, vig: 0.32, grain: 0.016, sat: 1.05 };

RLKIT.glsl = `
#define MAXT 120.0
#define STEPS 200
// uV[0..7] stacks (x, z, count, mat 0 gold 1 silver); uV[8..15] (glow, y, seed, -)
// uP: 0 field amount, 1 spin coin on, 2 spin angle, 3 spin x, 4 spin z, 5 field seed shift
const float CH = 0.17;
const int NLIGHT = 2;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  if (i == 0){ L = normalize(vec3(-0.45, 0.85, 0.35)); col = vec3(3.2, 3.0, 2.8); dist = 60.0; soft = 10.0; }
  else { L = normalize(vec3(0.6, 0.35, -0.75)); col = vec3(1.6, 1.4, 1.1); dist = 60.0; soft = 14.0; }
}
vec3 ambient(vec3 n){ return vec3(0.02, 0.022, 0.026)*(0.6 + 0.4*n.y); }
float box2(vec2 q, vec2 b, float s){ vec2 d = abs(q) - b; return 1.0 - smoothstep(-s, s, max(d.x, d.y)); }
float softbox(vec3 d, vec3 c, vec2 size, float s){
  float k = dot(d, c); if (k <= 0.0) return 0.0;
  vec3 r = normalize(cross(abs(c.y) > 0.9 ? vec3(0.0,0.0,1.0) : vec3(0.0,1.0,0.0), c)); vec3 u = cross(c, r);
  return box2(vec2(dot(d, r), dot(d, u))/k, size, s);
}
vec3 env(vec3 d){
  vec3 c = mix(vec3(0.004,0.004,0.005), vec3(0.012,0.012,0.014), smoothstep(-0.2, 0.6, d.y));
  if (BOUNCE == 0) return c + vec3(0.03,0.025,0.018)*smoothstep(0.25, 0.0, abs(d.y - 0.03));
  c += vec3(4.0,3.9,3.7)*softbox(d, vec3(0.0,1.0,0.0), vec2(0.5,0.9), 0.08);
  c += vec3(2.4,2.5,2.8)*softbox(d, normalize(vec3(-1.0,0.25,0.3)), vec2(0.08,0.7), 0.03);
  c += vec3(2.8,2.2,1.5)*softbox(d, normalize(vec3(1.0,0.2,-0.4)), vec2(0.1,0.6), 0.03);
  c += vec3(0.5,0.42,0.3)*smoothstep(0.08, 0.0, abs(d.y - 0.02))*0.25;
  return c;
}
float relief(vec2 xz){
  float r = length(xz), a = atan(xz.y, xz.x);
  float rim = smoothstep(0.84, 0.87, r)*smoothstep(0.975, 0.945, r);
  float star = smoothstep(0.02, 0.0, r - 0.4*(0.72 + 0.28*abs(cos(a*4.0))))*smoothstep(0.08, 0.1, r);
  float ring = smoothstep(0.012, 0.0, abs(r - 0.62) - 0.01);
  float dots = smoothstep(0.03, 0.0, length(vec2(r - 0.74, (fract(a*24.0/TAU + 0.5) - 0.5)*0.19)) - 0.012);
  return 0.016*rim + 0.009*star + 0.007*ring + 0.008*dots;
}
float coin(vec3 q, float seed){
  float r = length(q.xz);
  float a = atan(q.z, q.x) + seed;
  float reed = 0.0035*smoothstep(0.985, 1.0, r)*sin(a*96.0);
  float d = sdRCyl(q, 1.0, 0.07, 0.02) + reed;
  d -= relief(q.xz)*smoothstep(-0.025, 0.0, abs(q.y) - 0.07);
  return d;
}
float stackD(vec3 p, vec4 s, vec4 s2){
  float n = s.z; if (n <= 0.001) return 1e5;
  vec3 q = p - vec3(s.x, s2.y, s.y);
  float nTop = ceil(n), hgt = nTop*CH;
  float bd = sdBox(q - vec3(0.0, hgt*0.5 + 1.0, 0.0), vec3(1.08, hgt*0.5 + 1.1, 1.08)); if (bd > 0.25) return bd;
  float i0 = clamp(floor(q.y/CH), 0.0, nTop - 1.0);
  float best = 1e5;
  for (int j = -1; j <= 1; j++){
    float ii = i0 + float(j); if (ii < 0.0 || ii > nTop - 1.0) continue;
    float sd = s2.z*31.0 + ii*7.13;
    vec2 off = (vec2(h1(sd*13.0), h1(sd*13.0 + 1.0)) - 0.5)*0.07;
    float drop = (ii == nTop - 1.0 && fract(n) > 0.0) ? (1.0 - fract(n))*2.2 : 0.0;
    best = min(best, coin(q - vec3(off.x, ii*CH + CH*0.5 + drop, off.y), sd));
  }
  return best;
}
float fieldD(vec3 p){
  if (uP[0] <= 0.0) return 1e5;
  vec2 cell = floor(p.xz/2.6 + 0.5); vec2 c = cell*2.6;
  float rr = length(cell); if (rr > 7.5) return max(length(p.xz) - 7.5*2.6, 0.5);
  float hsh = h2(ivec2(cell) + ivec2(int(uP[5]), 0));
  float n = floor((2.0 + hsh*hsh*34.0)*uP[0]*(1.0 - 0.6*smoothstep(3.0, 7.5, rr)));
  float d = stackD(p, vec4(c.x, c.y, n, 0.0), vec4(0.0, 0.0, hsh*90.0, 0.0));
  vec2 lq = abs(p.xz - c); float border = 1.3 - max(lq.x, lq.y);
  return min(d, border + 0.08);
}
vec2 map(vec3 p){
  vec2 r = vec2(p.y, 3.0);
  for (int i = 0; i < 8; i++){ if (uV[i].z <= 0.0) continue; float d = stackD(p, uV[i], uV[8 + i]); if (d < r.x) r = vec2(d, uV[i].w > 0.5 ? 2.0 : 1.0); }
  r = opU(r, vec2(fieldD(p), 4.0));
  if (uP[1] > 0.0){
    vec3 q = p - vec3(uP[3], 1.0, uP[4]); q.xz = rot(uP[2])*q.xz;
    r = opU(r, vec2(coin(vec3(q.x, q.z, -q.y), 0.0), 1.0));
  }
  return r;
}
float glowAt(vec3 p){
  float g = 0.0;
  for (int i = 0; i < 8; i++){ if (uV[i].z <= 0.0 || uV[8 + i].x <= 0.0) continue; vec3 q = p - vec3(uV[i].x, uV[8 + i].y, uV[i].y);
    if (length(q.xz) < 1.15 && q.y > -0.1 && q.y < uV[i].z*CH + 0.3) g = max(g, uV[8 + i].x); }
  return g;
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (id < 2.5 || id > 3.5){
    float wear = fbm3(p*9.0, 3);
    m.metal = 1.0;
    m.alb = id > 1.5 && id < 2.5 ? vec3(0.86, 0.87, 0.9) : vec3(1.0, 0.76, 0.33);
    m.alb *= 0.9 + 0.12*wear;
    m.rough = 0.12 + 0.1*wear + 0.12*smoothstep(0.6, 0.0, abs(n.y));
    float g = glowAt(p); m.emit = vec3(1.0, 0.7, 0.3)*g*0.35*(0.5 + 0.5*abs(n.y));
  } else {
    float nz = fbm3(p*vec3(1.5, 0.0, 1.5), 3);
    m.alb = vec3(0.012); m.rough = 0.05 + 0.06*nz; m.spec = 0.9;
  }
  return m;
}
`;

const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const CH = 0.17;
// stack list -> uV; each { x, z, n, silver, glow, y, seed }
function V(stacks) {
  const v = []; for (let i = 0; i < 8; i++) { const s = stacks[i]; v[i] = s ? [s.x, s.z, Math.max(0, s.n), s.silver ? 1 : 0] : [0, 0, 0, 0]; v[8 + i] = s ? [s.glow ?? 0, s.y ?? 0, s.seed ?? i, 0] : [0, 0, 0, 0]; }
  return v;
}
function orbit(t, c, dist, h, a0, spd = 0.02, fov = 34, aper = 0.05) {
  const a = a0 + spd * t; return { pos: [c[0] + Math.sin(a) * dist, h, c[2] + Math.cos(a) * dist], tgt: c, fov, aper, focus: dist };
}
// count that grows coin by coin between t0 and t1 (fractional top coin drops in)
const grow = (t, t0, t1, n) => n * clamp(inv(t0, t1, t));
const stackTop = (s) => [s.x, (s.y ?? 0) + Math.max(1, Math.ceil(s.n)) * CH + 0.55, s.z];

// ---- overlay helpers (16:9)
function label3(ctx, t, t0, t1, s, p3, o = {}) { const p = project(p3); callout(ctx, t, t0, t1, s, p[0] + (o.dx ?? 0), p[1] + (o.dy ?? -70), o.line ? p[0] : null, p[1], { size: o.size ?? 30, sub: o.sub, subCol: o.subCol, col: o.col }); }
function headline(ctx, t, t0, t1, s, o = {}) {
  const a = fade(t, t0, t1, 0.4); if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; const dx = (1 - ease.out(clamp(inv(t0, t0 + 0.6, t)))) * -40;
  if (o.kicker) shadowText(ctx, o.kicker.toUpperCase(), 140 + dx, (o.y ?? 150) - 62, 26, RLKIT.accent, { align: 'left', weight: 600, ls: '5px' });
  shadowText(ctx, s, 140 + dx, o.y ?? 150, o.size ?? 64, o.col ?? '#fff', { align: 'left', maxW: 1100 });
  ctx.restore();
}
function strike(ctx, t, t0, x0, x1, y, col = '#ff5d5d') {
  const k = ease.out(clamp(inv(t0, t0 + 0.35, t))); if (k <= 0) return;
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 8;
  ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(lerp(x0, x1, k), y - 6 * k); ctx.stroke(); ctx.restore();
}
function stamp(ctx, t, t0, t1, s, x, y, o = {}) {
  const a = fade(t, t0, t1, 0.15); if (a <= 0) return;
  const k = 1 + 0.6 * (1 - ease.out(clamp(inv(t0, t0 + 0.22, t)))), size = o.size ?? 60, col = o.col ?? '#ff5d5d';
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(o.rot ?? -0.06); ctx.scale(k, k);
  font(ctx, size, 800); ctx.letterSpacing = '4px'; const w = ctx.measureText(s).width + size * 0.9, h = size * 1.6;
  ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 10); ctx.stroke();
  ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, 0, 4);
  if (o.sub) { font(ctx, size * 0.38, 600); ctx.fillText(o.sub, 0, h / 2 + size * 0.45); }
  ctx.restore();
}
function listCard(ctx, t, t0, t1, x, y, w, rows) {   // rows: [{ text, at, struck }]
  const a = fade(t, t0, t1); if (a <= 0) return;
  const rh = 78, h = rows.length * rh + 50;
  ctx.save(); ctx.globalAlpha *= a; card(ctx, x, y, w, h, 1);
  rows.forEach((r, i) => {
    const ra = clamp(inv(r.at, r.at + 0.35, t)); if (ra <= 0) return;
    const ry = y - h / 2 + 25 + rh * (i + 0.5);
    ctx.save(); ctx.globalAlpha *= ra;
    if (r.num) shadowText(ctx, r.num, x - w / 2 + 50, ry, 36, RLKIT.accent, { weight: 800 });
    shadowText(ctx, r.text, x - w / 2 + (r.num ? 95 : 40), ry, 36, r.col ?? '#fff', { align: 'left', weight: 600, maxW: w - 140 });
    ctx.restore();
    if (r.struck) { font(ctx, 36, 600); const tw = Math.min(ctx.measureText(r.text).width, w - 140); strike(ctx, t, r.struck, x - w / 2 + 30, x - w / 2 + 50 + tw, ry); }
  });
  ctx.restore();
}
function ledger(ctx, t, t0, t1, x, y, hiA, hiL, amt = '$200,000') {
  const a = fade(t, t0, t1); if (a <= 0) return;
  const w = 760, h = 330;
  ctx.save(); ctx.globalAlpha *= a; card(ctx, x, y, w, h, 1);
  shadowText(ctx, "THE BANK'S BOOKS", x, y - h / 2 + 42, 26, '#cfd3dc', { weight: 600, ls: '5px' });
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x - w / 2 + 40, y - h / 2 + 80); ctx.lineTo(x + w / 2 - 40, y - h / 2 + 80); ctx.moveTo(x, y - h / 2 + 80); ctx.lineTo(x, y + h / 2 - 30); ctx.stroke();
  const col = (on) => (on ? RLKIT.accent : '#ffffff');
  shadowText(ctx, 'ASSETS', x - w / 4, y - h / 2 + 115, 24, '#9aa0ab', { weight: 600, ls: '4px' });
  shadowText(ctx, 'LIABILITIES', x + w / 4, y - h / 2 + 115, 24, '#9aa0ab', { weight: 600, ls: '4px' });
  const ka = clamp(inv(t0 + 0.3, t0 + 0.7, t)), kl = clamp(inv(t0 + 0.6, t0 + 1.0, t));
  ctx.save(); ctx.globalAlpha *= ka; shadowText(ctx, 'Your loan', x - w / 4, y + 10, 38, col(hiA), { weight: 600 }); shadowText(ctx, '+' + amt, x - w / 4, y + 70, 46, col(hiA)); ctx.restore();
  ctx.save(); ctx.globalAlpha *= kl; shadowText(ctx, 'Your deposit', x + w / 4, y + 10, 38, col(hiL), { weight: 600 }); shadowText(ctx, '+' + amt, x + w / 4, y + 70, 46, col(hiL)); ctx.restore();
  ctx.restore();
}
function balance(ctx, t, t0, t1, x, y, val, o = {}) {
  const a = fade(t, t0, t1); if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; card(ctx, x, y, o.w ?? 560, 230, 1, { r: 30 });
  shadowText(ctx, (o.label ?? 'AVAILABLE BALANCE'), x, y - 60, 24, '#9aa0ab', { weight: 600, ls: '5px' });
  shadowText(ctx, val, x, y + 25, o.size ?? 84, '#ffffff');
  ctx.restore();
}
const money = (v) => '$' + Math.round(v).toLocaleString('en-US') + (Math.abs(v) < 1e5 ? '.00' : '');

const FLOOR_C = [0, 1.2, 0];
// ---------------------------------------------------------------- scenes
RLKIT.scenes.hook = {
  sfx(sc, S) { S('riser', 0.1); S('ding', T('come from') ); },
  gl(sc, t) {
    const c = orbit(t, [-1.9, 1.0, 0], 5.6 - 0.25 * t, 1.25, -0.5, 0.0, 30, 0.04);
    return { cam: c, P: [0, 1, t * 2.4, 0, 0], V: V([]) };
  },
  ui(ctx, sc, t) { headline(ctx, t, 0.3, sc.T.end + 0.3, 'Where does money come from?', { kicker: 'How banks create money', y: 200, size: 72 }); },
};
RLKIT.scenes.myths = {
  sfx(sc, S) { S('blip', T('government')); S('blip', T('Others')); S('stamp', T('mostly wrong')); },
  gl(sc, t) {
    const st = [{ x: -2.4, z: 0, n: 14 }, { x: 0, z: -1.2, n: 22, seed: 3 }, { x: 2.4, z: 0.3, n: 9, seed: 5 }];
    return { cam: orbit(t, [0, 1.6, 0], 11, 3.2, 0.3, 0.02, 34, 0.08), P: [0], V: V(st) };
  },
  ui(ctx, sc, t) {
    listCard(ctx, t, T('Most people') - 0.1, sc.T.end + 0.2, 560, 330, 820, [
      { text: 'The government prints it', at: T('government') - 0.2, struck: T('mostly wrong') },
      { text: 'Banks lend out savings', at: T('Others') - 0.1, struck: T('mostly wrong') + 0.15 }]);
    stamp(ctx, t, T('mostly wrong'), sc.T.end + 0.2, 'MOSTLY WRONG', 560, 520, { size: 52 });
  },
};
RLKIT.scenes.nothing = {
  sfx(sc, S) { for (let i = 0; i < 6; i++) S('blip', T('ordinary') + i * 0.35); S('stamp', T('nothing')); S('ding', T('loan')); },
  gl(sc, t) {
    const n = grow(t, T('ordinary') - 0.3, T('loan') + 0.6, 26);
    return { cam: orbit(t, [0, 2.2, 0], 9, 2.6, -0.2, 0.03, 34, 0.06), P: [0], V: V([{ x: 0, z: 0, n, glow: E(t, T('nothing'), T('nothing') + 0.5) * (1 - E(t, T('loan') + 1, T('loan') + 2)) }]) };
  },
  ui(ctx, sc, t) {
    headline(ctx, t, T('created') - 0.2, sc.T.end + 0.3, 'Created by an ordinary bank', { y: 160, size: 56 });
    stamp(ctx, t, T('nothing'), sc.T.end + 0.2, 'OUT OF NOTHING', 1480, 300, { size: 54, col: RLKIT.accent, rot: 0.05 });
    callout(ctx, t, T('loan') - 0.1, sc.T.end + 0.2, 'the moment someone takes out a loan', 1440, 860, null, null, { size: 28 });
  },
};
RLKIT.scenes.yours = {
  sfx(sc, S) { S('blip', T('cash')); S('ding', T('number')); S('stamp', T('a deposit')); },
  gl(sc, t) { return { cam: orbit(t, [-1.5, 0.6, 0], 7.5, 2.4, 0.5, 0.02, 34, 0.06), P: [0], V: V([{ x: -3, z: 0, n: 3 }, { x: -1.1, z: 0.8, n: 2, seed: 4 }]) }; },
  ui(ctx, sc, t) {
    label3(ctx, t, T('cash') - 0.1, sc.T.end + 0.2, 'cash in your wallet', stackTop({ x: -2.1, z: 0.4, n: 3 }), { dy: -120, line: true });
    const val = 12480 * ease.out(clamp(inv(T('number'), T('number') + 1.2, t)));
    balance(ctx, t, T('number') - 0.2, sc.T.end + 0.2, 1370, 470, money(val));
    title(ctx, t, T('a deposit'), sc.T.end + 0.2, '= a deposit', 1370, 650, 54, { col: RLKIT.accent });
  },
};
RLKIT.scenes.share = {
  sfx(sc, S) { S('riser', T('ninety seven') - 0.6); S('stamp', T('ninety seven') + 0.6); S('blip', T('three percent')); },
  gl(sc, t) {
    const nd = grow(t, T('In the UK'), T('percent') + 0.3, 97), nc = grow(t, T('Notes') - 0.2, T('three percent'), 3);
    const c = orbit(t, [0, 7.8, 0], 36, 5.5, 0.0, 0.004, 34, 0.0);
    return { cam: c, P: [0], V: V([{ x: -3.2, z: 0, n: nd, glow: 0.2 }, { x: 3.2, z: 0, n: nc, silver: true, seed: 2 }]) };
  },
  ui(ctx, sc, t) {
    headline(ctx, t, sc.T.at + 0.2, sc.T.end + 0.2, 'Deposits are almost all the money', { kicker: 'Bank of England, 2014', y: 160, size: 52 });
    const pd = project([-3.2, 97 * CH * clamp(inv(T('In the UK'), T('percent') + 0.3, t)) + 0.5, 0]), pc = project([3.2, 3 * CH + 0.5, 0]);
    const nd = Math.round(97 * clamp(inv(T('In the UK'), T('percent') + 0.3, t)));
    if (t > T('In the UK')) callout(ctx, t, T('In the UK'), sc.T.end + 0.2, nd + '%', pd[0] - 260, Math.max(pd[1], 300), null, null, { size: 64, sub: 'bank deposits', col: RLKIT.accent });
    callout(ctx, t, T('Notes') - 0.1, sc.T.end + 0.2, '3%', pc[0] + 240, pc[1] - 80, pc[0] + 40, pc[1], { size: 64, sub: 'notes & coins', subCol: '#dfe3ea' });
  },
};
const MULT = [100, 90, 81, 73, 66];
RLKIT.scenes.textbook = {
  sfx(sc, S) { S('blip', T('hundred dollars')); S('blip', T('lends out ninety')); S('blip', T('eighty one')); S('ding', T('money multiplier')); S('stamp', T('not how')); },
  gl(sc, t) {
    const at = [T('hundred dollars'), T('lends out ninety'), T('eighty one'), T('and so on'), T('and so on') + 0.35];
    const st = MULT.map((v, i) => ({ x: -5.2 + i * 2.6, z: 0, n: grow(t, at[i] - 0.1, at[i] + 0.7, v / 5), seed: i * 3, silver: false,
      y: -8 * E(t, T('not how') + 0.2, T('not how') + 1.6) * (1 + i * 0.15) }));
    return { cam: orbit(t, [0, 1.5, 0], 15, 4.0, -0.05, 0.01, 34, 0.05), P: [0], V: V(st) };
  },
  ui(ctx, sc, t) {
    headline(ctx, t, sc.T.at + 0.1, T('textbook') + 0.2, 'So where do deposits come from?', { y: 160, size: 56 });
    headline(ctx, t, T('textbook') - 0.1, sc.T.end + 0.2, 'The textbook story', { kicker: 'the "money multiplier"', y: 160, size: 56 });
    const at = [T('hundred dollars'), T('lends out ninety'), T('eighty one'), T('and so on'), T('and so on') + 0.35];
    MULT.forEach((v, i) => { if (t < T('not how') + 0.2) label3(ctx, t, at[i], T('not how') + 0.3, '$' + v, [-5.2 + i * 2.6, (v / 5) * CH + 0.6, 0], { dy: -40, size: 34 }); });
    stamp(ctx, t, T('not how'), sc.T.end + 0.2, "NOT HOW IT WORKS", W / 2, 560, { size: 64, sub: 'Bank of England, 2014' });
  },
};
RLKIT.scenes.loan = {
  sfx(sc, S) { S('blip', T('borrow')); S('buzz', T('vault')); S('ding', T('types')); S('ding', T('owe it')); S('stamp', T('Two new entries')); S('blip', T('Your loan')); S('blip', T('And your deposit')); },
  gl(sc, t) {
    const nd = grow(t, T('types') - 0.1, T('your account') + 0.4, 20), nl = grow(t, T('writes down') - 0.1, T('owe it') + 0.6, 20);
    const st = [{ x: 1.4, z: 0, n: nd, glow: E(t, T('brand new'), T('brand new') + 0.4) }, { x: -1.4, z: 0, n: nl, silver: true, seed: 6 }];
    return { cam: orbit(t, [2.6, 1.6, 0], 11, 3.2, 0.1, 0.012, 34, 0.06), P: [0], V: V(st) };
  },
  ui(ctx, sc, t) {
    headline(ctx, t, sc.T.at + 0.1, T('borrow') - 0.1, 'The real version', { kicker: 'simpler, and stranger', y: 160, size: 60 });
    headline(ctx, t, T('borrow') - 0.1, T('Two new entries') - 0.2, 'You borrow $200,000', { kicker: 'buying a house', y: 160, size: 60 });
    stamp(ctx, t, T('vault') - 0.1, T('types') - 0.1, 'NO VAULT', 1500, 330, { size: 48 });
    { const g = project([1.4, 20 * CH * clamp(inv(T('types') - 0.1, T('your account') + 0.4, t)) + 0.3, 0]), sv = project([-1.4, 20 * CH * clamp(inv(T('writes down') - 0.1, T('owe it') + 0.6, t)) + 0.3, 0]);
      callout(ctx, t, T('types'), T('Two new entries'), 'your account', 1180, 420, g[0], g[1], { size: 30, sub: '+$200,000' });
      callout(ctx, t, T('owe it') - 0.2, T('Two new entries'), 'you owe the bank', 1180, 700, sv[0], sv[1], { size: 30, sub: '$200,000', subCol: '#dfe3ea' }); }
    ledger(ctx, t, T('Two new entries') - 0.1, sc.T.end + 0.2, 1420, 470, t > T('Your loan') - 0.1 && t < T('And your deposit'), t > T('And your deposit') - 0.1);
  },
};
RLKIT.scenes.appeared = {
  sfx(sc, S) { S('stamp', T('just appeared')); },
  gl(sc, t) {
    const st = [{ x: 0, z: 0, n: 20, glow: 0.6 + 0.4 * E(t, T('just appeared'), T('just appeared') + 0.4) }, { x: -3.6, z: -2.5, n: 7, seed: 9 }, { x: 3.7, z: -2.2, n: 11, seed: 11 }, { x: -1.6, z: -4.5, n: 5, seed: 13 }, { x: 2, z: -5, n: 8, seed: 17 }];
    return { cam: orbit(t, [0, 1.4, -1.5], 12.5, 3.6, -0.2, 0.02, 34, 0.06), P: [0], V: V(st) };
  },
  ui(ctx, sc, t) {
    headline(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, "Nobody else's balance went down", { y: 160, size: 56 });
    for (const [x, z, n] of [[-3.6, -2.5, 7], [3.7, -2.2, 11]]) label3(ctx, t, sc.T.at + 0.6, sc.T.end + 0.2, 'unchanged', [x, n * CH + 0.5, z], { size: 24, dy: -40 });
    stamp(ctx, t, T('just appeared'), sc.T.end + 0.2, 'IT JUST APPEARED', W / 2, 880, { size: 54, col: RLKIT.accent, rot: 0.03 });
  },
};
RLKIT.scenes.circulate = {
  sfx(sc, S) { S('whoosh', T('moves') - 0.2); S('whoosh', T('circulating') - 0.2); },
  gl(sc, t) {
    const x = lerp(-4, 0, E(t, T('moves') - 0.3, T('moves') + 0.9)) + lerp(0, 4, E(t, T('circulating') - 0.2, T('circulating') + 1.2));
    return { cam: orbit(t, [0, 1.2, 0], 14, 3.0, 0, 0.0, 34, 0.04), P: [0], V: V([{ x, z: 0, n: 20, glow: 0.25 }]) };
  },
  ui(ctx, sc, t) {
    const lab = [['your bank', -4], ["seller's bank", 0], ['the economy', 4]];
    lab.forEach(([s, x], i) => { const p = project([x, 0, 1.6]); callout(ctx, t, sc.T.at + 0.2 + i * 0.2 + (i === 2 ? T('circulating') - sc.T.at - 0.4 : 0), sc.T.end + 0.2, s, p[0], p[1] + 30, null, null, { size: 28 }); });
    headline(ctx, t, T('circulating') - 0.1, sc.T.end + 0.2, 'It circulates as real money, for years', { y: 160, size: 52 });
  },
};
RLKIT.scenes.reverse = {
  sfx(sc, S) { S('whooshDown', T('disappears') - 0.3); S('stamp', T('gone')); },
  gl(sc, t) {
    const k1 = 1 - E(t, T('repay') - 0.1, T('disappears') + 0.5) * 0.45, k2 = 1 - E(t, T('Pay off') - 0.1, T('gone'));
    const n = 20 * Math.min(k1, 1) * (t > T('Pay off') - 0.1 ? k2 / 1 * 0.55 / 0.55 : 1);
    const nn = t < T('Pay off') - 0.1 ? 20 * k1 : 20 * 0.55 * k2;
    return { cam: orbit(t, [0, 1.6, 0], 10.5, 3.0, -0.25, 0.015, 34, 0.06), P: [0], V: V([{ x: 1.4, z: 0, n: Math.floor(nn) + (nn % 1 > 0.001 ? 0 : 0), glow: 0 }, { x: -1.4, z: 0, n: Math.floor(nn), silver: true, seed: 6 }]) };
  },
  ui(ctx, sc, t) {
    headline(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, 'It works in reverse', { kicker: 'repaying destroys money', y: 160, size: 60 });
    stamp(ctx, t, T('gone'), sc.T.end + 0.2, 'GONE', W / 2, 560, { size: 90 });
  },
};
RLKIT.scenes.limits = {
  sfx(sc, S) { S('riser', T('unlimited') - 0.5); S('buzz', T('No')); S('blip', T('First')); S('blip', T('Second')); S('blip', T('third')); S('whooshDown', T('borrow less')); },
  gl(sc, t) {
    const f = E(t, sc.T.at, T('unlimited') + 0.8) * (1 - E(t, T('No'), T('No') + 0.9));
    const rates = E(t, T('rates rise'), T('less money') + 0.5);
    const show = E(t, T('Three things') - 0.3, T('Three things') + 0.5);
    return { cam: f > 0.01 ? orbit(t, [0, 3, 0], 24, 9, 0.2, 0.02, 34, 0.0) : orbit(t, [6.2, 1.2, 0], 9.5, 2.8, 1.1, 0.015, 34, 0.05),
      P: [f * 1.2, 0, 0, 0, 0, 3], V: V(f > 0.01 ? [] : [{ x: 3.6, z: 0, n: show * 20 * (1 - 0.55 * rates), glow: 0 }]) };
  },
  ui(ctx, sc, t) {
    headline(ctx, t, sc.T.at + 0.1, T('No') + 0.3, 'Can banks create unlimited money?', { y: 160, size: 56 });
    stamp(ctx, t, T('No'), T('Three things') + 0.2, 'NO', W / 2, 540, { size: 110 });
    listCard(ctx, t, T('Three things') - 0.1, sc.T.end + 0.2, 560, 520, 860, [
      { num: '1', text: 'They need borrowers who repay', at: T('First') - 0.1 },
      { num: '2', text: 'Rules: hold capital to absorb losses', at: T('Second') - 0.1 },
      { num: '3', text: 'The central bank sets interest rates', at: T('third') - 0.1 }]);
    headline(ctx, t, T('Three things') - 0.1, sc.T.end + 0.2, 'Three things hold them back', { y: 160, size: 56 });
    const r = 1 + 4 * E(t, T('rates rise'), T('rates rise') + 1.2);
    if (t > T('rates rise') - 0.2) callout(ctx, t, T('rates rise') - 0.2, sc.T.end + 0.2, 'interest rate', 1250, 760, null, null, { size: 30, sub: r.toFixed(2) + '%', subCol: '#ff8a7a' });
  },
};
RLKIT.scenes.reserve = {
  sfx(sc, S) { S('stamp', T('zero')); S('blip', T('Central banks do')); S('ding', T("somebody's")); },
  gl(sc, t) { return { cam: orbit(t, [0, 1.0, 0], 8.5, 2.4, 0.3, 0.02, 34, 0.06), P: [0], V: V([{ x: 0, z: 0, n: 14, glow: E(t, T('you actually spend'), T('you actually spend') + 0.6) * 0.8 }, { x: -2.6, z: -1.5, n: 5, silver: true, seed: 3 }]) }; },
  ui(ctx, sc, t) {
    headline(ctx, t, sc.T.at + 0.1, T('Central banks do') - 0.1, 'Required reserves in the US', { kicker: 'Federal Reserve', y: 160, size: 56 });
    title(ctx, t, T('zero') - 0.1, T('Central banks do') - 0.1, '0%', 1450, 470, 220, { col: RLKIT.accent });
    title(ctx, t, T('March') - 0.1, T('Central banks do') - 0.1, 'since March 2020', 1450, 640, 46);
    headline(ctx, t, T('Central banks do') - 0.1, sc.T.end + 0.2, 'Central banks create reserves', { kicker: 'money banks use to pay each other', y: 160, size: 56 });
    label3(ctx, t, T('reserves') - 0.1, sc.T.end + 0.2, 'reserves', [-2.6, 5 * CH + 0.5, -1.5], { size: 28, dy: -60 });
    label3(ctx, t, T('you actually spend') - 0.1, sc.T.end + 0.2, 'your money', [0, 14 * CH + 0.5, 0], { size: 30, sub: "starts as someone's loan", dy: -90, line: true });
  },
};
RLKIT.scenes.matters = {
  sfx(sc, S) { S('riser', T('floods') - 0.6); S('ding', T('house prices')); S('ding', T('inflation')); S('whooshDown', T('shrinks') - 0.3); },
  gl(sc, t) {
    const f = 0.25 + 1.05 * E(t, T('lend a lot') - 0.2, T('floods') + 1.2) - 0.85 * E(t, T('stop lending'), T('economy slows') + 0.6);
    return { cam: orbit(t, [0, 2.5, 0], 22, 7.5, -0.3, 0.025, 34, 0.0), P: [Math.max(0.05, f), 0, 0, 0, 0, 7] };
  },
  ui(ctx, sc, t) {
    headline(ctx, t, sc.T.at + 0.1, T('lend a lot') - 0.1, 'Why it matters to you', { y: 160, size: 60 });
    headline(ctx, t, T('lend a lot') - 0.1, T('stop lending') - 0.1, 'Banks lend a lot → new money floods in', { y: 160, size: 52 });
    listCard(ctx, t, T('house prices') - 0.2, T('stop lending') - 0.1, 1520, 520, 520, [{ text: 'House prices ↑', at: T('house prices') - 0.2, col: RLKIT.accent }, { text: 'Inflation ↑', at: T('inflation') - 0.2, col: RLKIT.accent }]);
    headline(ctx, t, T('stop lending') - 0.1, T("That's why") - 0.1, 'Lending stops → money shrinks', { y: 160, size: 52 });
    listCard(ctx, t, T('shrinks') - 0.2, T("That's why") - 0.1, 1520, 520, 560, [{ text: 'Money supply ↓', at: T('shrinks') - 0.2, col: '#ff8a7a' }, { text: 'Economy slows', at: T('economy slows') - 0.2, col: '#ff8a7a' }]);
    headline(ctx, t, T("That's why") - 0.1, sc.T.end + 0.2, 'One of the biggest forces in the economy', { kicker: 'central banks watch it closely', y: 160, size: 52 });
  },
};
RLKIT.scenes.outro = {
  sfx(sc, S) { S('ding', T('your balance')); S('stamp', T('existence')); },
  gl(sc, t) {
    const c = orbit(t, [1.9, 1.0, 0], 6.0, 1.3, 0.25, 0.0, 30, 0.04);
    return { cam: c, P: [0, 1, t * 2.0, 0, 0], V: V([]) };
  },
  ui(ctx, sc, t) {
    balance(ctx, t, T('your balance') - 0.2, DURATION + 1, 1400, 420, money(12480));
    const s = 'typed into existence.', k = clamp(inv(T('typed') - 0.1, T('existence') + 0.4, t)), n = Math.round(s.length * k);
    if (n > 0) shadowText(ctx, s.slice(0, n) + (Math.floor(t * 3) % 2 ? '|' : ' '), 1400, 610, 46, RLKIT.accent, { weight: 600, font: 'Inter' });
  },
};
