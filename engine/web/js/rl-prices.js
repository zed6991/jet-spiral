// Real kit: "Why Do Prices Keep Going Up?" (shorts/prices-up). Warm dark studio on a walnut table: a crusty loaf on a
// board, a gold coin stack beside it that grows as the price rises, a silver "pay" stack, and a hovering glossy oil drop.
'use strict';
RLKIT.accent = '#ffcf5c';
RLKIT.spp = 12;
RLKIT.expo = 1.05;
RLKIT.look = { bloom: 0.4, vig: 0.34, grain: 0.018, sat: 1.06 };

RLKIT.glsl = `
#define MAXT 80.0
#define STEPS 200
// uV[0..3] stacks (x, z, count, silver); uV[4..7] (glow, y, seed, -)
// uP: 0 bread on, 1 oil drop on, 2 oil x, 3 oil y, 4 oil z, 5 oil scale, 6 wobble time, 7 warm key, 8 bread x
const float CH = 0.17;
const int NLIGHT = 2;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  if (i == 0){ L = normalize(vec3(-0.55, 0.75, 0.45)); col = vec3(3.0, 2.6, 2.1)*uP[7]; dist = 60.0; soft = 9.0; }
  else { L = normalize(vec3(0.7, 0.4, -0.6)); col = vec3(1.1, 1.2, 1.4); dist = 60.0; soft = 14.0; }
}
vec3 ambient(vec3 n){ return vec3(0.03, 0.025, 0.022)*(0.6 + 0.4*n.y); }
float box2(vec2 q, vec2 b, float s){ vec2 d = abs(q) - b; return 1.0 - smoothstep(-s, s, max(d.x, d.y)); }
float softbox(vec3 d, vec3 c, vec2 size, float s){
  float k = dot(d, c); if (k <= 0.0) return 0.0;
  vec3 r = normalize(cross(abs(c.y) > 0.9 ? vec3(0.0,0.0,1.0) : vec3(0.0,1.0,0.0), c)); vec3 u = cross(c, r);
  return box2(vec2(dot(d, r), dot(d, u))/k, size, s);
}
vec3 env(vec3 d){
  vec3 c = mix(vec3(0.006,0.005,0.004), vec3(0.02,0.016,0.012), smoothstep(-0.2, 0.6, d.y));
  // warm bokeh of a far kitchen
  for (int i = 0; i < 10; i++){
    float fi = float(i);
    vec3 bd = normalize(vec3((h1(fi*3.0)*2.0-1.0)*1.2, h1(fi*3.0+1.0)*0.5 + 0.05, -1.0));
    c += vec3(1.0, 0.6, 0.3)*smoothstep(0.9990, 0.9994, dot(d, bd))*0.25*(0.3 + h1(fi + 30.0));
  }
  if (BOUNCE == 0) return c;
  c += vec3(3.6,3.3,3.0)*softbox(d, vec3(0.0,1.0,0.0), vec2(0.5,0.9), 0.08);
  c += vec3(2.6,2.2,1.6)*softbox(d, normalize(vec3(-1.0,0.3,0.4)), vec2(0.12,0.6), 0.04);
  c += vec3(1.6,1.8,2.2)*softbox(d, normalize(vec3(1.0,0.2,-0.4)), vec2(0.1,0.6), 0.03);
  return c;
}
float relief(vec2 xz){
  float r = length(xz), a = atan(xz.y, xz.x);
  float rim = smoothstep(0.84, 0.87, r)*smoothstep(0.975, 0.945, r);
  float star = smoothstep(0.02, 0.0, r - 0.4*(0.72 + 0.28*abs(cos(a*4.0))))*smoothstep(0.08, 0.1, r);
  float ring = smoothstep(0.012, 0.0, abs(r - 0.62) - 0.01);
  return 0.016*rim + 0.009*star + 0.007*ring;
}
float coin(vec3 q, float seed){
  float r = length(q.xz), a = atan(q.z, q.x) + seed;
  float d = sdRCyl(q, 1.0, 0.07, 0.02) + 0.003*smoothstep(0.985, 1.0, r)*sin(a*96.0);
  return d - relief(q.xz)*smoothstep(-0.025, 0.0, abs(q.y) - 0.07);
}
float stackD(vec3 p, vec4 s, vec4 s2){
  float n = s.z; if (n <= 0.001) return 1e5;
  vec3 q = (p - vec3(s.x, s2.y, s.y))/0.5;
  float nTop = ceil(n), hgt = nTop*CH;
  float bd = sdBox(q - vec3(0.0, hgt*0.5 + 1.0, 0.0), vec3(1.08, hgt*0.5 + 1.1, 1.08)); if (bd > 0.25) return bd*0.5;
  float i0 = clamp(floor(q.y/CH), 0.0, nTop - 1.0);
  float best = 1e5;
  for (int j = -1; j <= 1; j++){
    float ii = i0 + float(j); if (ii < 0.0 || ii > nTop - 1.0) continue;
    float sd = s2.z*31.0 + ii*7.13;
    vec2 off = (vec2(h1(sd*13.0), h1(sd*13.0 + 1.0)) - 0.5)*0.07;
    float drop = (ii == nTop - 1.0 && fract(n) > 0.0) ? (1.0 - fract(n))*2.2 : 0.0;
    best = min(best, coin(q - vec3(off.x, ii*CH + CH*0.5 + drop, off.y), sd));
  }
  return best*0.5;
}
float sdEll(vec3 p, vec3 r){ float k0 = length(p/r), k1 = length(p/(r*r)); return k0*(k0 - 1.0)/k1; }
// loaf of bread sitting on a board at (uP[8], 0, 0)
float bread(vec3 p){
  if (uP[0] <= 0.0) return 1e5;
  vec3 q = p - vec3(uP[8], 0.16, 0.0);
  if (length(q) > 1.4) return length(q) - 1.2;
  float base = sdRCyl(vec3(q.x*0.55, q.y - 0.18, q.z), 0.52, 0.18, 0.14);
  float dome = sdEll(q - vec3(0.0, 0.3, 0.0), vec3(0.98, 0.42, 0.55));
  float d = smin(base, dome, 0.12);
  // three diagonal scores on top
  vec2 s = q.xz; s = rot(0.6)*s; float g = abs(fract(s.x*1.6 + 0.5) - 0.5)/1.6;
  float cut = smoothstep(0.05, 0.0, g)*smoothstep(0.35, 0.55, q.y)*step(abs(s.x), 0.9);
  d += 0.05*cut;
  d += 0.018*(fbm3(q*7.0, 4) - 0.5) + 0.006*(noise3(q*40.0) - 0.5);
  return d*0.8;
}
float board(vec3 p){ if (uP[0] <= 0.0) return 1e5; return sdBox(p - vec3(uP[8], 0.08, 0.0), vec3(1.5, 0.07, 0.9)) - 0.015; }
float oil(vec3 p){
  if (uP[1] <= 0.0) return 1e5;
  float s = uP[5];
  vec3 q = (p - vec3(uP[2], uP[3], uP[4]))/s;
  float w = uP[6];
  q.y *= 1.0 + 0.06*sin(w*5.0); q.xz *= 1.0 - 0.03*sin(w*5.0);
  float d = length(q - vec3(0.0, -0.1, 0.0)) - 0.62;
  // teardrop tip
  float tip = sdEll(q - vec3(0.0, 0.32, 0.0), vec3(0.28, 0.62, 0.28));
  d = smin(d, tip, 0.25);
  d += 0.015*sin(q.x*6.0 + w*3.0)*sin(q.y*5.0 - w*2.0);
  return d*s*0.85;
}
vec2 map(vec3 p){
  vec2 r = vec2(p.y, 3.0);
  for (int i = 0; i < 4; i++){ if (uV[i].z <= 0.0) continue; float d = stackD(p, uV[i], uV[4 + i]); if (d < r.x) r = vec2(d, uV[i].w > 0.5 ? 2.0 : 1.0); }
  r = opU(r, vec2(bread(p), 4.0));
  r = opU(r, vec2(board(p), 5.0));
  r = opU(r, vec2(oil(p), 6.0));
  return r;
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (id < 2.5){
    float wear = fbm3(p*18.0, 3);
    m.metal = 1.0; m.alb = id > 1.5 ? vec3(0.86, 0.87, 0.9) : vec3(1.0, 0.76, 0.33); m.alb *= 0.9 + 0.12*wear;
    m.rough = 0.14 + 0.1*wear + 0.12*smoothstep(0.6, 0.0, abs(n.y));
  } else if (id < 3.5){
    // walnut table, satin
    vec3 wp = p*vec3(0.3, 1.0, 2.0);
    float g = fbm3(vec3(wp.x*0.6, 0.0, wp.z) + vec3(0.0, 0.0, fbm3(p*0.3, 2)*3.0), 4);
    m.alb = mix(vec3(0.05,0.027,0.014), vec3(0.15,0.08,0.04), 0.5 + 0.5*sin(g*26.0));
    m.rough = 0.25 + 0.1*g; m.spec = 0.8;
  } else if (id < 4.5){
    vec3 q = p - vec3(uP[8], 0.16, 0.0);
    float top = smoothstep(0.15, 0.6, q.y);
    vec2 s = rot(0.6)*q.xz; float g = abs(fract(s.x*1.6 + 0.5) - 0.5)/1.6;
    float cut = smoothstep(0.06, 0.0, g)*smoothstep(0.35, 0.55, q.y);
    float nz = fbm3(q*14.0, 4);
    vec3 crust = mix(vec3(0.62, 0.36, 0.14), vec3(0.36, 0.17, 0.06), top*0.8 + 0.3*nz);
    crust = mix(crust, vec3(0.86, 0.72, 0.5), cut*0.85);
    float flour = smoothstep(0.62, 0.8, fbm3(q*30.0, 2))*top;
    m.alb = mix(crust, vec3(0.9, 0.86, 0.8), flour*0.7);
    m.rough = 0.82; m.spec = 0.35; m.sss = 0.3; m.sssCol = vec3(1.0, 0.6, 0.3); m.spec = 0.5;
  } else if (id < 5.5){
    vec3 q = p - vec3(uP[8], 0.0, 0.0);
    float g = fbm3(vec3(q.x*0.8, q.y*8.0, q.z*6.0), 4);
    m.alb = mix(vec3(0.42, 0.26, 0.13), vec3(0.6, 0.4, 0.22), 0.5 + 0.5*sin(g*20.0 + q.z*4.0));
    m.rough = 0.55;
  } else {
    m.alb = vec3(0.03, 0.022, 0.012); m.rough = 0.03; m.spec = 1.0;
  }
  return m;
}
`;

const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const CH = 0.17 * 0.5;
function cam(pos, tgt, fov = 34, aper = 0.04) { return { pos, tgt, fov, aper, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
function V(stacks) { const v = []; for (let i = 0; i < 4; i++) { const s = stacks[i]; v[i] = s ? [s.x, s.z, Math.max(0, s.n), s.silver ? 1 : 0] : [0, 0, 0, 0]; v[4 + i] = s ? [0, 0, s.seed ?? i, 0] : [0, 0, 0, 0]; } return v; }
function P(o = {}, t = 0) {
  const ob = o.oil ?? 0;
  return [o.bread ?? 1, ob > 0 ? 1 : 0, o.ox ?? 0, o.oy ?? 1.5, o.oz ?? 0, 0.55 * ob, t, o.warm ?? 1, o.bx ?? 0];
}
const stackTopY = (n) => Math.ceil(Math.max(1, n)) * CH + 0.15;
function chips(ctx, t, t0, t1, items, y, lit) {
  const a = fade(t, t0, t1); if (a <= 0) return;
  const w = 300, gap = 30, x0 = W / 2 - (items.length * w + (items.length - 1) * gap) / 2 + w / 2;
  items.forEach(([s, at], i) => {
    const ka = clamp(inv(at, at + 0.3, t)); if (ka <= 0) return;
    const x = x0 + i * (w + gap), on = lit && t > lit;
    ctx.save(); ctx.globalAlpha *= a * ka; card(ctx, x, y + (1 - ease.out(ka)) * 30, w, 130, 1, on ? { stroke: RLKIT.accent, fill: 'rgba(40,28,6,0.7)' } : {});
    shadowText(ctx, s, x, y + (1 - ease.out(ka)) * 30, 50, on ? RLKIT.accent : '#fff', { weight: 800 });
    if (on) shadowText(ctx, '⚡ energy', x, y + 105, 30, RLKIT.accent, { weight: 600 });
    ctx.restore();
  });
}
function priceTag(ctx, t, t0, t1, x, y, v) {
  const a = fade(t, t0, t1); if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(0.05);
  card(ctx, 0, 0, 300, 130, 1, { fill: 'rgba(250,246,236,0.96)', stroke: 'rgba(0,0,0,0.25)', r: 12 });
  ctx.shadowBlur = 0; font(ctx, 72, 800); ctx.fillStyle = '#1b1b1b'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('€' + v.toFixed(2), 0, 4);
  ctx.restore();
}

// ---------------------------------------------------------------- scenes
RLKIT.scenes.hook = {
  sfx(sc, S) { S('riser', 0.1); S('stamp', T('marching') ); S('stamp', T('costs more')); },
  gl(sc, t, lt) { const k = ease.out(clamp(lt / 7));
    return { cam: cam([1.6 - 1.0 * k, 1.7 - 0.3 * k, 6.2 - 1.2 * k], [0, 0.5, 0], 34, 0.05), P: P({}, t), V: V([]) }; },
  ui(ctx, sc, t) {
    const n = Math.round(320000 * ease.out(clamp(inv(0.2, T('marching') + 0.2, t))));
    title(ctx, t, 0.2, sc.T.end + 0.3, n.toLocaleString('en-US'), W / 2, 290, 140, { col: '#fff' });
    title(ctx, t, T('marching') - 0.2, sc.T.end + 0.3, 'marching in France', W / 2, 420, 56, { col: RLKIT.accent });
    title(ctx, t, T('Germany') - 0.1, sc.T.end + 0.3, '+ protests in Germany', W / 2, 500, 44, { col: '#ddd' });
    stamp(ctx, t, T('costs more'), sc.T.end + 0.3, 'EVERYTHING COSTS MORE', W / 2, 1180, { size: 58, col: '#ff6b6b' });
  },
};
RLKIT.scenes.why = {
  sfx(sc, S) { S('ding', T('going up')); },
  gl(sc, t, lt) {
    const n = 4 + 10 * E(t, sc.T.at + 0.2, T('going up') + 0.8);
    return { cam: cam([0.4, 1.7, 6.6], [0.6, 0.6, 0.4], 34, 0.04), P: P({ bx: -0.6 }, t), V: V([{ x: 0.85, z: 1.35, n }]) }; },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.3, 'WHY DO PRICES', W / 2, 280, 76, { ls: '4px' });
    title(ctx, t, T('going up') - 0.1, sc.T.end + 0.3, 'KEEP GOING UP?', W / 2, 390, 90, { col: RLKIT.accent, ls: '4px' });
  },
};
RLKIT.scenes.bread = {
  sfx(sc, S) { S('blip', T('farm')); S('blip', T('oven')); S('blip', T('truck')); },
  gl(sc, t, lt) {
    return { cam: cam([-1.2 + 0.8 * lt / 5, 1.0, 3.6], [0, 0.45, 0], 34, 0.06), P: P({}, t), V: V([]) }; },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.3, 'TO MAKE BREAD', W / 2, 280, 76, { ls: '4px' });
    chips(ctx, t, T('farm') - 0.2, sc.T.end + 0.3, [['farm', T('farm') - 0.1], ['oven', T('oven') - 0.1], ['truck', T('truck') - 0.1]], 440, null);
  },
};
RLKIT.scenes.energy = {
  sfx(sc, S) { S('ding', T('energy')); S('riser', T('twenty') - 0.7); S('stamp', T('percent')); },
  gl(sc, t, lt) {
    const o = E(t, T('energy') - 0.2, T('energy') + 0.6);
    return { cam: cam([0.4, 1.4, 5.2], [0.2, 0.9, 0], 34, 0.05), P: P({ oil: o, ox: 1.3, oy: 1.75 + 0.06 * Math.sin(t * 1.6), oz: -0.6 }, t), V: V([]) }; },
  ui(ctx, sc, t) {
    chips(ctx, t, sc.T.at - 0.3, T('In Europe') + 0.2, [['farm', -1], ['oven', -1], ['truck', -1]], 440, T('energy') - 0.15);
    title(ctx, t, T('In Europe') - 0.1, sc.T.end + 0.3, 'ENERGY IN EUROPE', W / 2, 290, 64, { ls: '4px' });
    const v = 19 * ease.out(clamp(inv(T('twenty') - 0.4, T('percent') + 0.2, t)));
    title(ctx, t, T('twenty') - 0.4, sc.T.end + 0.3, '+' + Math.round(v) + '%', W / 2, 440, 170, { col: '#ff6b6b' });
    title(ctx, t, T('a year') - 0.1, sc.T.end + 0.3, 'vs a year ago', W / 2, 570, 46, { col: '#ddd' });
  },
};
RLKIT.scenes.oil = {
  sfx(sc, S) { S('stamp', T('war')); S('whoosh', T('ship') - 0.2); },
  gl(sc, t, lt) {
    return { cam: cam([1.2 * Math.sin(lt * 0.3), 1.6, 4.6], [0, 1.6, 0], 32, 0.05), P: P({ bread: 0, oil: 1.6, ox: 0, oy: 1.55 + 0.05 * Math.sin(t * 1.6), oz: 0 }, t), V: V([]) }; },
  ui(ctx, sc, t) {
    title(ctx, t, T('war') - 0.1, sc.T.end + 0.3, 'WAR WITH IRAN', W / 2, 290, 84, { col: '#ff6b6b', ls: '4px' });
    title(ctx, t, T('oil') - 0.1, sc.T.end + 0.3, 'oil harder to ship', W / 2, 400, 56, { col: '#fff' });
  },
};
RLKIT.scenes.pass = {
  sfx(sc, S) { S('blip', T('bakery')); S('ding', T('so do you')); S('stamp', T('inflation')); },
  gl(sc, t, lt) {
    const n = 8 + 10 * E(t, T('so do you') - 0.4, T('so do you') + 0.8);
    return { cam: cam([0.3, 2.0, 7.0], [0.6, 0.8, 0.4], 34, 0.04), P: P({ bx: -0.6 }, t), V: V([{ x: 0.85, z: 1.35, n }]) }; },
  ui(ctx, sc, t) {
    title(ctx, t, T('bakery') - 0.1, sc.T.end + 0.3, 'the bakery pays more…', W / 2, 270, 58);
    title(ctx, t, T('so do you') - 0.1, sc.T.end + 0.3, '…so do you', W / 2, 360, 72, { col: RLKIT.accent });
    priceTag(ctx, t, T('bakery') - 0.1, sc.T.end + 0.3, 330, 640, 2.0 + 0.6 * E(t, T('so do you') - 0.4, T('so do you') + 0.8));
    stamp(ctx, t, T('inflation'), sc.T.end + 0.3, 'INFLATION', W / 2, 1150, { size: 96, col: RLKIT.accent });
  },
};
RLKIT.scenes.outro = {
  sfx(sc, S) { S('whooshDown', T('keep up') - 0.2); S('stamp', T("they're marching")); },
  gl(sc, t, lt) {
    const np = 10 + 12 * E(t, sc.T.at + 0.2, T('life gets') + 0.6), nw = 10 + 4 * E(t, sc.T.at + 0.2, T('life gets') + 0.6);
    return { cam: cam([0, 1.9 + 0.3 * lt / 5, 6.6 + 0.6 * lt / 5], [0, 1.0, 0], 34, 0.03), P: P({ bread: 0 }, t), V: V([{ x: -0.75, z: 0, n: np }, { x: 0.75, z: 0, n: nw, silver: true, seed: 5 }]) }; },
  ui(ctx, sc, t) {
    const pp = project([-0.75, stackTopY(10 + 12 * E(t, sc.T.at + 0.2, T('life gets') + 0.6)), 0]), pw = project([0.75, stackTopY(10 + 4 * E(t, sc.T.at + 0.2, T('life gets') + 0.6)), 0]);
    callout(ctx, t, sc.T.at + 0.2, sc.T.end + 0.3, 'prices', pp[0] - 40, pp[1] - 70, null, null, { size: 58, col: RLKIT.accent });
    callout(ctx, t, sc.T.at + 0.4, sc.T.end + 0.3, 'pay', pw[0] + 40, pw[1] - 70, null, null, { size: 58, col: '#dfe3ea' });
    title(ctx, t, T("they're marching") - 0.1, DURATION + 1, "THAT'S WHY THEY'RE MARCHING", W / 2, 300, 58, { ls: '2px', maxW: 1000 });
  },
};
