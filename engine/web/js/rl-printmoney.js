// Real kit: "Why Can't a Country Just Print More Money?" (shorts/print-money). A walnut market table with a floured oak
// bread board holding ten scored batard loaves, next to stacks of embossed, reeded gold coins. New coins rain down onto
// the stacks ("the king prints"), the price of one loaf goes from one coin to two, and for Zimbabwe the stacks tower.
'use strict';
RLKIT.accent = '#ffcf5c';
RLKIT.spp = 12;
RLKIT.expo = 1.25;
RLKIT.shutter = 0.5;
RLKIT.look = { bloom: 0.4, vig: 0.28, grain: 0.016, sat: 1.06, fill: 7.0, backdrop: [0.34, 0.27, 0.2] };
RLKIT.glsl = `
#define MAXT 50.0
#define STEPS 220
// uP: 0 time, 1 loaves shown (0..10), 2 coin rain amount, 3 rain x, 4 rain z, 5 coin glow, 6 rain top y, 7 bread warm glow
// uV[0..7] coin stacks (x, z, count, -), uV[8..15] (glow, y, seed, -)
const float CS = 0.3;
const float CH = 0.051;
const int NLIGHT = 3;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  if (i == 0){ L = normalize(vec3(-0.5, 0.8, 0.55)); col = vec3(3.5, 3.1, 2.6); dist = 30.0; soft = 16.0; }
  else if (i == 1){ L = normalize(vec3(0.85, 0.4, -0.45)); col = vec3(1.4, 1.6, 2.0); dist = 30.0; soft = 12.0; }
  else { L = normalize(vec3(0.3, 0.3, 0.95)); col = vec3(0.6, 0.55, 0.5); dist = 30.0; soft = 10.0; }
}
vec3 ambient(vec3 n){ return vec3(0.036, 0.032, 0.028)*(0.6 + 0.4*n.y); }
vec3 env(vec3 d){
  vec3 c = vec3(0.01, 0.008, 0.006) + vec3(0.03, 0.025, 0.02)*smoothstep(-0.1, 0.6, d.y);
  if (BOUNCE == 1){
    c += vec3(3.0, 2.8, 2.5)*smoothstep(0.86, 0.9, dot(d, normalize(vec3(-0.5, 0.8, 0.5))));
    c += vec3(1.8, 1.9, 2.2)*smoothstep(0.04, 0.0, abs(d.y - 0.25))*smoothstep(0.2, 0.6, d.x);
    c += vec3(0.5, 0.32, 0.18)*smoothstep(0.3, 0.0, abs(d.y + 0.1));
  }
  return c;
}
float sdEll(vec3 p, vec3 r){ float k0 = length(p/r), k1 = length(p/(r*r)); return k0*(k0 - 1.0)/k1; }
float relief(vec2 xz){
  float r = length(xz), a = atan(xz.y, xz.x);
  float rim = smoothstep(0.84, 0.87, r)*smoothstep(0.975, 0.945, r);
  float star = smoothstep(0.02, 0.0, r - 0.4*(0.72 + 0.28*abs(cos(a*4.0))))*smoothstep(0.08, 0.1, r);
  float ring = smoothstep(0.012, 0.0, abs(r - 0.62) - 0.01);
  float dots = smoothstep(0.03, 0.0, length(vec2(r - 0.74, (fract(a*24.0/TAU + 0.5) - 0.5)*0.19)) - 0.012);
  return 0.016*rim + 0.009*star + 0.007*ring + 0.008*dots;
}
float coin1(vec3 q, float seed){            // unit coin (radius 1)
  float r = length(q.xz), a = atan(q.z, q.x) + seed;
  float d = sdRCyl(q, 1.0, 0.07, 0.02) + 0.0035*smoothstep(0.985, 1.0, r)*sin(a*96.0);
  return d - relief(q.xz)*smoothstep(-0.025, 0.0, abs(q.y) - 0.07);
}
float coin(vec3 q, float seed){ return coin1(q/CS, seed)*CS; }
float stackD(vec3 p, vec4 s, vec4 s2){
  float n = s.z; if (n <= 0.001) return 1e5;
  vec3 q = p - vec3(s.x, s2.y, s.y);
  float nTop = ceil(n), hgt = nTop*CH;
  float bd = sdBox(q - vec3(0.0, hgt*0.5 + 0.4, 0.0), vec3(0.34, hgt*0.5 + 0.45, 0.34)); if (bd > 0.1) return bd;
  float i0 = clamp(floor(q.y/CH), 0.0, nTop - 1.0);
  float best = 1e5;
  for (int j = -1; j <= 1; j++){
    float ii = i0 + float(j); if (ii < 0.0 || ii > nTop - 1.0) continue;
    float sd = s2.z*31.0 + ii*7.13;
    vec2 off = (vec2(h1(sd*13.0), h1(sd*13.0 + 1.0)) - 0.5)*0.022;
    float drop = (ii == nTop - 1.0 && fract(n) > 0.0) ? (1.0 - fract(n))*0.7 : 0.0;
    best = min(best, coin(q - vec3(off.x, ii*CH + CH*0.5 + drop, off.y), sd));
  }
  return best;
}
vec3 loafPos(int i){ float fi = float(i); return vec3(-3.05 + mod(fi, 5.0)*0.62 + 0.05*sin(fi*3.1), 0.12, -0.45 + floor(fi/5.0)*0.92 + 0.04*cos(fi*2.3)); }
float loaf(vec3 p, int i){
  vec3 q = p - loafPos(i); q.xz = rot(0.08*sin(float(i)*1.7))*q.xz;
  float d = sdEll(q - vec3(0.0, 0.02, 0.0), vec3(0.2, 0.165, 0.41));
  d = max(d, -q.y - 0.0);
  float s = q.z*1.0 + q.x*0.9;                                    // three diagonal score slashes on the crown
  float g = smoothstep(0.06, 0.0, abs(fract(s*2.6 + 0.5) - 0.5)*0.38)*smoothstep(0.07, 0.14, q.y)*step(abs(q.z), 0.32);
  return d + 0.035*g;
}
vec2 map(vec3 p){
  vec2 res = vec2(p.y, 1.0);                                       // walnut table
  float board = sdBox(p - vec3(-1.8, 0.06, 0.0), vec3(1.6, 0.05, 1.05)) - 0.012;
  board = max(board, -sdCyl(p - vec3(-3.25, 0.06, 0.0), 0.07, 0.2));    // hanging hole
  res = opU(res, vec2(board, 2.0));
  if (uP[1] > 0.0 && sdBox(p - vec3(-1.8, 0.3, 0.0), vec3(1.6, 0.35, 1.0)) < 0.1){
    float d = 1e5;
    for (int i = 0; i < 10; i++){ if (float(i) >= uP[1]) break; d = min(d, loaf(p, i)); }
    res = opU(res, vec2(d, 3.0));
  }
  for (int i = 0; i < 8; i++){ if (uV[i].z <= 0.0) continue; res = opU(res, vec2(stackD(p, uV[i], uV[8 + i]), 4.0)); }
  if (uP[2] > 0.0){                                                 // freshly printed coins tumbling down onto a stack
    vec3 c = vec3(uP[3], uP[6], uP[4]);
    if (sdBox(p - vec3(c.x, c.y + 3.2, c.z), vec3(0.7, 3.4, 0.7)) < 0.1){
      float d = 1e5;
      for (int i = 0; i < 9; i++){
        float fi = float(i); if (fi >= uP[2]*9.0) break;
        float ph = uP[0]*1.15 + h1(fi*7.0 + 3.0) + shutterJ()*0.012, cyc = floor(ph); ph = fract(ph);
        vec3 o = vec3((h1(cyc*5.0 + fi) - 0.5)*0.5, 6.0*(1.0 - ph*ph), (h1(cyc*3.0 + fi*2.0) - 0.5)*0.5);
        vec3 q = p - c - o;
        q.xy = rot(ph*7.0 + fi)*q.xy; q.yz = rot(ph*5.0 + fi*2.0)*q.yz;
        d = min(d, coin(q, fi));
      }
      res = opU(res, vec2(d, 4.0));
    }
  }
  return res;
}
float glowAt(vec3 p){
  float g = 0.0;
  for (int i = 0; i < 8; i++){ if (uV[i].z <= 0.0 || uV[8 + i].x <= 0.0) continue; vec3 q = p - vec3(uV[i].x, uV[8 + i].y, uV[i].y);
    if (length(q.xz) < 0.36 && q.y > -0.05 && q.y < uV[i].z*CH + 0.1) g = max(g, uV[8 + i].x); }
  return max(g, uP[5]);
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (id < 1.5){                                                   // walnut planks along x
    float plank = floor(p.z/0.55); float pz = fract(p.z/0.55);
    float g = fbm3(vec3(p.x*0.6, plank*7.0, pz*9.0 + plank*3.0), 5);
    float ring = 0.5 + 0.5*sin((p.z*14.0 + g*6.0) + plank*2.0);
    m.alb = vec3(0.3, 0.17, 0.09)*(0.75 + 0.35*g + 0.12*ring)*(0.9 + 0.2*h1(plank*13.0));
    m.alb *= 1.0 - 0.65*smoothstep(0.02, 0.0, min(pz, 1.0 - pz));
    m.rough = 0.34 + 0.12*g; m.spec = 0.9;
  } else if (id < 2.5){                                            // pale oak board, end-grain rings on the edges, knife marks, flour
    float g = fbm3(vec3(p.x*0.8, p.y*30.0, p.z*9.0), 4), streak = noise3(vec3(p.x*1.5, 0.0, p.z*40.0));
    m.alb = vec3(0.5, 0.34, 0.19)*(0.78 + 0.3*g + 0.1*streak);
    float knife = smoothstep(0.004, 0.0, abs(fract(p.x*7.0 + p.z*3.0 + 3.0*noise3(p*2.0)) - 0.5) - 0.495)*step(0.1, p.y);
    m.alb *= 1.0 - 0.15*knife;
    float flour = smoothstep(0.62, 0.8, fbm3(p*6.0, 4))*step(0.105, p.y);
    m.alb = mix(m.alb, vec3(0.9, 0.88, 0.84), flour*0.35);
    m.rough = 0.6 + 0.2*flour;
  } else if (id < 3.5){                                            // bread crust, pale torn "ears" at the scores, flour dust
    int bi = 0; float bd = 1e5;
    for (int i = 0; i < 10; i++){ float d = length(p - loafPos(i)); if (d < bd){ bd = d; bi = i; } }
    vec3 q = p - loafPos(bi);
    float s = q.z*1.0 + q.x*0.9, sc = smoothstep(0.08, 0.0, abs(fract(s*2.6 + 0.5) - 0.5)*0.38)*smoothstep(0.08, 0.16, q.y)*step(abs(q.z), 0.3);
    float g = fbm3(p*14.0, 4), bl = fbm3(p*40.0, 3);
    vec3 crust = mix(vec3(0.24, 0.09, 0.025), vec3(0.5, 0.25, 0.07), smoothstep(0.0, 0.18, q.y)*0.55 + 0.45*g);
    crust *= 0.85 + 0.3*h1(float(bi)*9.0);
    crust = mix(crust, vec3(0.22, 0.09, 0.03), smoothstep(0.65, 0.9, bl)*0.5);       // blistered darker spots
    vec3 ear = vec3(0.86, 0.72, 0.5);
    m.alb = mix(crust, ear, sc);
    float flour = smoothstep(0.5, 0.8, fbm3(p*9.0 + float(bi), 3))*smoothstep(0.05, 0.15, q.y);
    m.alb = mix(m.alb, vec3(0.92, 0.9, 0.86), flour*0.3*(1.0 - sc));
    m.rough = 0.55 + 0.2*g; m.sss = 0.25; m.sssCol = vec3(1.0, 0.6, 0.3);
    m.emit = vec3(1.0, 0.55, 0.2)*uP[7]*0.06*(0.4 + 0.6*smoothstep(0.0, 0.2, q.y));
  } else {                                                         // gold coins
    float wear = fbm3(p*30.0, 3);
    m.metal = 1.0; m.alb = vec3(1.0, 0.76, 0.33)*(0.9 + 0.12*wear);
    m.rough = 0.12 + 0.1*wear + 0.12*smoothstep(0.6, 0.0, abs(n.y));
    m.emit = vec3(1.0, 0.7, 0.3)*glowAt(p)*0.3*(0.5 + 0.5*abs(n.y));
  }
  return m;
}
`;
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const YEL = RLKIT.accent, RED = '#ff6a4d';
const CH = 0.051;
function cam(pos, tgt, fov = 34, aper = 0.0) { return { pos, tgt, fov, aper, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const grow = (t, t0, t1, a, b) => lerp(a, b, clamp(inv(t0, t1, t)));
function V(stacks) {
  const v = []; for (let i = 0; i < 8; i++) { const s = stacks[i]; v[i] = s ? [s.x, s.z, Math.max(0, s.n), 0] : [0, 0, 0, 0]; v[8 + i] = s ? [s.glow ?? 0, s.y ?? 0, s.seed ?? i, 0] : [0, 0, 0, 0]; }
  return v;
}
// P: time, loaves, rain, rain x, rain z, coin glow, rain top, bread glow
const P = (t, o = {}) => [t, o.loaves ?? 10, o.rain ?? 0, o.rx ?? 0.95, o.rz ?? 0.1, o.glow ?? 0, o.ry ?? 0.6, o.bread ?? 0];
const LOAF = (i) => [-3.05 + (i % 5) * 0.62, 0.32, -0.45 + Math.floor(i / 5) * 0.92];
const A = { x: 0.5, z: 0.1 }, B = { x: 0.95, z: 0.1, seed: 5 };
const tagStack = (s, n) => [s.x, n * CH + 0.12, s.z];

// price tag hung from a pin above a 3D point
function tag(ctx, t, t0, t1, p3, s, o = {}) {
  const a = fade(t, t0, t1, 0.25); if (a <= 0) return; const [x, y, z] = project(p3); if (z <= 0) return;
  const k = spring(inv(t0, t0 + 0.6, t)), tx = clamp(x + (o.dx ?? 0), 260, W - 300), ty = y + (o.dy ?? -220), sw = 0.08 * Math.sin((t - t0) * 5) * Math.exp(-(t - t0) * 2);
  ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(tx, ty + 50); ctx.stroke();
  ctx.translate(tx, ty); ctx.rotate(sw); ctx.scale(k, k);
  font(ctx, o.size ?? 64, 900); const w = ctx.measureText(s).width + 80, h = (o.size ?? 64) * 1.6;
  ctx.fillStyle = o.fill ?? '#f6efe0'; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 24; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 14); ctx.fill(); ctx.shadowBlur = 0;
  ctx.fillStyle = '#2b2b2b'; ctx.beginPath(); ctx.arc(-w / 2 + 22, 0, 8, 0, TAU); ctx.fill();
  ctx.fillStyle = o.col ?? '#1d1d1d'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, 10, 4);
  ctx.restore();
}
function arrows(ctx, t, t0, t1, from3, to3, col = YEL) {
  const a = fade(t, t0, t1, 0.3); if (a <= 0) return; const p0 = project(from3), p1 = project(to3);
  for (let i = 0; i < 4; i++) { const k = ((t - t0) * 0.7 + i / 4) % 1; const x = lerp(p0[0], p1[0], k), y = lerp(p0[1], p1[1], k) - Math.sin(k * Math.PI) * 140;
    ctx.save(); ctx.globalAlpha = a * Math.sin(k * Math.PI); ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 20; ctx.beginPath(); ctx.arc(x, y, 26, 0, TAU); ctx.fill(); ctx.restore(); }
}
RLKIT.under = (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, 600); g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 600);
  const b = ctx.createLinearGradient(0, 1380, 0, 1700); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(0.5, 'rgba(0,0,0,0.5)'); b.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = b; ctx.fillRect(0, 1380, W, 320);
};
const WIDE = cam([-0.9, 3.1, 7.4], [-1.0, 0.35, 0.0], 36, 0.01);

RLKIT.scenes.hook = {
  sfx(sc, S) { S('press', 0.05); S('coins', 0.25); S('ding', T('everyone rich')); },
  gl(sc, t) { const k = E(t, 0, sc.T.end);
    return { cam: cam([0.2 - 0.5 * k, 2.2 - 0.2 * k, 4.6 - 0.4 * k], [0.4, 0.75, 0.0], 36, 0.015), P: P(t, { rain: 1, ry: 10 * CH }), V: V([{ ...A, n: 10 }, { ...B, n: grow(t, 0, sc.T.end, 2, 10) }]) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, 0.05, T('everyone rich') - 0.1, 'JUST PRINT MORE?', W / 2, 300, 118, { hi: [5, 6, 7, 8, 9], stagger: 0.03 });
    kinetic(ctx, t, T('everyone rich') - 0.1, sc.T.end, 'EVERYONE RICH?', W / 2, 300, 120, { hi: [9, 10, 11, 12], stagger: 0.03 });
  },
};
RLKIT.scenes.island = {
  sfx(sc, S) { S('whoosh', sc.T.at); S('blip', T('ten loaves')); S('coins', T('ten coins'), { gain: -6 }); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end);
    return { cam: cam(lerp3(WIDE.pos, [-0.6, 2.8, 6.8], k), WIDE.tgt, 36, 0.01), P: P(t, { loaves: grow(t, T('ten loaves') - 0.4, T('ten loaves') + 0.5, 0, 10.99) }),
      V: V([{ ...A, n: grow(t, T('ten coins') - 0.3, T('ten coins') + 0.6, 0, 10) }]) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'A TINY ISLAND', W / 2, 300, 120, { stagger: 0.03 });
    pin3(ctx, t, T('ten loaves') - 0.1, sc.T.end, [-1.8, 0.45, -0.45], '10 loaves', { dx: -60, dy: -330 });
    pin3(ctx, t, T('ten coins') - 0.1, sc.T.end, tagStack(A, 10), '10 coins', { dx: 120, dy: -420 });
  },
};
RLKIT.scenes.price = {
  sfx(sc, S) { S('cash', T('one coin')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end);
    return { cam: cam([0.45 - 0.25 * k, 1.55, 3.3 - 0.2 * k], [-0.25, 0.28, 0.5], 34, 0.012), P: P(t), V: V([{ x: 0.05, z: 0.55, n: 1, glow: 0.3 * E(t, T('one coin'), T('one coin') + 0.4) }, { ...A, n: 9, x: 0.6, z: -0.5 }]) }; },
  ui(ctx, sc, t) { tag(ctx, t, T('one coin') - 0.15, sc.T.end + 0.1, LOAF(9), '1 COIN', { dx: -40, dy: -380 }); kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'ONE LOAF', W / 2, 300, 120, { bar: false }); },
};
RLKIT.scenes.king = {
  sfx(sc, S) { S('press', T('king prints') - 0.1); S('coins', T('king prints') + 0.3); S('coins', T('more coins') + 0.2, { gain: -4 }); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end);
    return { cam: cam([1.6 - 0.4 * k, 1.7 + 0.2 * k, 3.6], [0.75, 0.55, 0.1], 36, 0.012), P: P(t, { rain: E(t, T('king prints') - 0.2, T('king prints') + 0.3), ry: 0.6 }),
      V: V([{ ...A, n: 10 }, { ...B, n: grow(t, T('king prints') + 0.1, sc.T.end, 0, 10) }]) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'THE KING PRINTS', W / 2, 300, 110, { hi: [11, 12, 13, 14, 15], stagger: 0.03 });
    counter(ctx, t, T('king prints'), sc.T.end, 10, 20, W / 2, 470, 120, (v) => Math.round(v) + ' coins', { dur: Math.max(0.8, sc.T.end - T('king prints') - 0.3), col: YEL });
  },
};
RLKIT.scenes.richer = {
  sfx(sc, S) { S('ding', sc.T.at + 0.05); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end);
    return { cam: cam([1.9 - 0.3 * k, 1.5 + 0.3 * k, 3.6 - 0.3 * k], [0.7, 0.4, 0.1], 34, 0.01), P: P(t, { glow: 0.5 + 0.3 * Math.sin(t * 6) }), V: V([{ ...A, n: 10 }, { ...B, n: 10 }]) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.02, sc.T.end, 'RICHER!', W / 2, 330, 170, { hi: [0, 1, 2, 3, 4, 5, 6], stagger: 0.04 }); },
};
RLKIT.scenes.same = {
  sfx(sc, S) { S('whoosh', sc.T.at); S('blip', T('only makes')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end);
    return { cam: cam([-2.1 + 0.4 * k, 2.4, 4.6 - 0.3 * k], [-1.8, 0.3, 0.0], 36, 0.012), P: P(t), V: V([{ ...A, n: 10 }, { ...B, n: 10 }]) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'BUT THE BREAD?', W / 2, 300, 120, { stagger: 0.03 });
    pin3(ctx, t, T('only makes') - 0.1, sc.T.end, [-1.8, 0.45, 0.45], 'still 10 loaves', { dx: 0, dy: -480, sub: 'no extra bread' });
  },
};
RLKIT.scenes.chase = {
  sfx(sc, S) { S('coins', T('chasing') - 0.1, { gain: -6 }); S('whoosh', T('same bread')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end);
    return { cam: cam(lerp3([-0.2, 3.8, 7.6], [-0.5, 3.4, 7.0], k), [-0.3, 0.35, 0.0], 38, 0.01), P: P(t), V: V([{ ...A, n: 10 }, { ...B, n: 10 }]) }; },
  ui(ctx, sc, t) {
    arrows(ctx, t, T('chasing') - 0.2, sc.T.end + 0.2, [0.75, 0.6, 0.1], [-1.2, 0.4, 0.0]);
    kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'MORE COINS', W / 2, 270, 120, { stagger: 0.03 });
    kinetic(ctx, t, T('same bread') - 0.1, sc.T.end, 'SAME BREAD', W / 2, 410, 96, { bar: false, col: YEL, stagger: 0.03 });
  },
};
RLKIT.scenes.up = {
  sfx(sc, S) { S('riser', T('goes up') - 0.5); S('cash', T('two coins')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end);
    return { cam: cam([0.45 - 0.25 * k, 1.55, 3.3 - 0.2 * k], [-0.25, 0.28, 0.5], 34, 0.012), P: P(t), V: V([{ x: 0.05, z: 0.55, n: grow(t, T('two coins') - 0.3, T('two coins') + 0.1, 1, 2), glow: 0.3 }, { ...A, n: 9, x: 0.6, z: -0.5 }]) }; },
  ui(ctx, sc, t) {
    tag(ctx, t, sc.T.at, T('two coins') - 0.05, LOAF(9), '1 COIN', { dx: -40, dy: -380 });
    tag(ctx, t, T('two coins') - 0.05, sc.T.end + 0.1, LOAF(9), '2 COINS', { dx: -40, dy: -380, col: '#c0261b' });
    kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'PRICE GOES UP', W / 2, 300, 116, { col: RED, bar: false, stagger: 0.03 });
  },
};
RLKIT.scenes.nobody = {
  sfx(sc, S) { S('stamp', T('Nobody') + 0.2); S('blip', T('buys less')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end);
    return { cam: cam(lerp3([-0.4, 2.9, 6.6], [-0.7, 2.5, 6.0], k), [-0.8, 0.35, 0.0], 36, 0.01), P: P(t), V: V([{ ...A, n: 10 }, { ...B, n: 10 }]) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'NOBODY RICHER', W / 2, 290, 112, { col: '#fff', stagger: 0.03 });
    kinetic(ctx, t, T('buys less') - 0.2, sc.T.end, 'EACH COIN BUYS LESS', W / 2, 420, 78, { col: YEL, bar: false, stagger: 0.02 });
  },
};
RLKIT.scenes.infl = {
  sfx(sc, S) { S('stamp', sc.T.at + 0.15); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end);
    return { cam: cam([0.6 - 0.5 * k, 1.9, 4.2 - 0.3 * k], [-0.3, 0.4, 0.2], 36, 0.012), P: P(t, { glow: 0.2 }), V: V([{ ...A, n: 10 }, { ...B, n: 10 }]) }; },
  ui(ctx, sc, t) { stamp(ctx, t, sc.T.at + 0.12, sc.T.end + 0.1, 'INFLATION', W / 2, 340, { size: 120, col: RED, rot: -0.05 }); },
};
const ZIM = [[0.5, 0.1], [0.95, 0.1], [0.75, -0.45], [1.3, -0.3], [0.2, -0.55], [1.5, 0.3], [0.1, 0.55], [1.15, 0.6]];
RLKIT.scenes.zim = {
  sfx(sc, S) { S('whoosh', sc.T.at); S('coins', sc.T.at + 0.4); S('stamp', T('like this')); S('ding', T('prices were')); S('riser', T('doubling') - 0.4); for (let i = 0; i < 5; i++) S('blip', T('doubling') + 0.1 + i * 0.3); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end);
    const st = ZIM.map(([x, z], i) => ({ x, z, n: grow(t, sc.T.at + 0.1 * i, sc.T.end, 6, 30 + ((i * 37) % 40)), seed: i * 4 }));
    return { cam: cam([2.8 - 0.4 * k, 1.4 + 1.6 * k, 4.4 + 0.6 * k], [0.4, 0.9 + 0.5 * k, 0.0], 38, 0.01), P: P(t, { rain: 1, rx: 0.75, rz: -0.45, ry: 2.2 }), V: V(st) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'ZIMBABWE', W / 2, 270, 130, { stagger: 0.03 });
    title(ctx, t, sc.T.at + 0.4, sc.T.end, '2008', W / 2, 390, 70, { col: YEL });
    const d = clamp(inv(T('doubling') - 0.1, T('every day') + 0.6, t)), day = Math.floor(d * 7);
    if (t > T('doubling') - 0.1) { counter(ctx, t, T('doubling') - 0.1, sc.T.end, 1, 1, W / 2, 560, 96, () => 'Z$' + (Math.pow(2, day) * 100).toLocaleString('en-US'), { dur: 0.1, label: 'a loaf, day ' + (day + 1) });
      title(ctx, t, T('every day') - 0.1, sc.T.end, '×2 every day', W / 2, 700, 54, { col: RED }); }
  },
};
RLKIT.scenes.end = {
  sfx(sc, S) { S('ding', T('bread is')); },
  gl(sc, t) { const k = E(t, sc.T.at, DURATION);
    return { cam: cam([-1.3 + 0.4 * k, 1.5 - 0.2 * k, 3.4 - 0.5 * k], [-1.75, 0.3, 0.1], 34, 0.012), P: P(t, { bread: E(t, T('bread is') - 0.2, T('bread is') + 0.6) }), V: V([{ ...A, n: 10 }, { ...B, n: 10 }]) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, T('bread is') - 0.45, "MONEY ISN'T WEALTH", W / 2, 300, 96, { bar: false, stagger: 0.025 });
    kinetic(ctx, t, T('bread is') + 0.05, DURATION + 1, 'THE BREAD IS.', W / 2, 300, 130, { hi: [4, 5, 6, 7, 8], stagger: 0.03 });
  },
};
