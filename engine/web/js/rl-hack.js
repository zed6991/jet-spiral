// Real kit: "How Hackers Stole $6.3 Billion With One Laptop" (shorts/hack-billions). Black studio with a mirror floor:
// a field of reeded gold coin stacks, a steel vault door, and a laptop whose screen streams code (red when hacked)
// while a ribbon of coins flies off the stacks into it.
'use strict';
RLKIT.accent = '#ffcf5c';
RLKIT.spp = 14;
RLKIT.expo = 1.08;
RLKIT.look = { bloom: 0.45, vig: 0.34, grain: 0.018, sat: 1.05 };

RLKIT.glsl = `
#define MAXT 120.0
#define STEPS 200
// uV[0..7] stacks (x, z, count, -); uV[8..15] (glow, y, seed, -)
// uP: 0 field amount, 1 field seed, 2 laptop on, 3 laptop x, 4 laptop z, 5 laptop yaw, 6 lid angle, 7 screen red,
//     8 vault on, 9 coin stream, 10 stream time, 11 screen power, 12 field drain (coins missing from tops)
const float CH = 0.17;
const int NLIGHT = 2;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  if (i == 0){ L = normalize(vec3(-0.45, 0.85, 0.35)); col = vec3(3.0, 2.85, 2.65); dist = 60.0; soft = 10.0; }
  else { L = normalize(vec3(0.6, 0.35, -0.75)); col = vec3(1.5, 1.3, 1.05); dist = 60.0; soft = 14.0; }
}
vec3 ambient(vec3 n){ return vec3(0.02, 0.022, 0.026)*(0.6 + 0.4*n.y); }
float box2(vec2 q, vec2 b, float s){ vec2 d = abs(q) - b; return 1.0 - smoothstep(-s, s, max(d.x, d.y)); }
float softbox(vec3 d, vec3 c, vec2 size, float s){
  float k = dot(d, c); if (k <= 0.0) return 0.0;
  vec3 r = normalize(cross(abs(c.y) > 0.9 ? vec3(0.0,0.0,1.0) : vec3(0.0,1.0,0.0), c)); vec3 u = cross(c, r);
  return box2(vec2(dot(d, r), dot(d, u))/k, size, s);
}
vec3 env(vec3 d){
  vec3 c = mix(vec3(0.004,0.004,0.005), vec3(0.012,0.012,0.015), smoothstep(-0.2, 0.6, d.y));
  if (BOUNCE == 0) return c + vec3(0.03,0.025,0.018)*smoothstep(0.25, 0.0, abs(d.y - 0.03));
  c += vec3(4.0,3.9,3.7)*softbox(d, vec3(0.0,1.0,0.0), vec2(0.5,0.9), 0.08);
  c += vec3(2.4,2.5,2.8)*softbox(d, normalize(vec3(-1.0,0.25,0.3)), vec2(0.08,0.7), 0.03);
  c += vec3(2.8,2.2,1.5)*softbox(d, normalize(vec3(1.0,0.2,-0.4)), vec2(0.1,0.6), 0.03);
  return c;
}
float relief(vec2 xz){
  float r = length(xz), a = atan(xz.y, xz.x);
  float rim = smoothstep(0.84, 0.87, r)*smoothstep(0.975, 0.945, r);
  // a generic circuit-ish crypto mark: ring + three bars
  float ring = smoothstep(0.012, 0.0, abs(r - 0.5) - 0.03);
  vec2 q = xz; float bars = 0.0;
  for (int i = 0; i < 3; i++){ float y0 = -0.22 + 0.22*float(i); bars = max(bars, box2(q - vec2(0.0, y0), vec2(0.26 - 0.05*abs(float(i) - 1.0), 0.045), 0.012)); }
  float dots = smoothstep(0.03, 0.0, length(vec2(r - 0.72, (fract(a*20.0/TAU + 0.5) - 0.5)*0.15)) - 0.014);
  return 0.016*rim + 0.008*ring + 0.008*bars + 0.007*dots;
}
float coin(vec3 q, float seed){
  float r = length(q.xz);
  float a = atan(q.z, q.x) + seed;
  float d = sdRCyl(q, 1.0, 0.07, 0.02) + 0.0035*smoothstep(0.985, 1.0, r)*sin(a*96.0);
  return d - relief(q.xz)*smoothstep(-0.025, 0.0, abs(q.y) - 0.07);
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
  float hsh = h2(ivec2(cell) + ivec2(int(uP[1]), 0));
  float n = floor((2.0 + hsh*hsh*34.0)*uP[0]*(1.0 - 0.6*smoothstep(3.0, 7.5, rr))*(1.0 - uP[12]*(0.6 + 0.4*h2(ivec2(cell) + ivec2(3, 9)))));
  if (uP[2] > 0.0 && length(c - vec2(uP[3], uP[4])) < 3.2) n = 0.0;
  float d = stackD(p, vec4(c.x, c.y, n, 0.0), vec4(0.0, 0.0, hsh*90.0, 0.0));
  vec2 lq = abs(p.xz - c); float border = 1.3 - max(lq.x, lq.y);
  return min(d, border + 0.08);
}
// ---- laptop (scale ~ 3 x 2 units, lid hinged at the back)
vec3 lapLocal(vec3 p){ vec3 q = p - vec3(uP[3], 0.0, uP[4]); q.xz = rot(uP[5])*q.xz; return q; }
vec3 lidLocal(vec3 q){ vec3 l = q - vec3(0.0, 0.12, -1.0); l.yz = rot(uP[6])*l.yz; return l; }
float laptop(vec3 p){
  if (uP[2] <= 0.0) return 1e5;
  vec3 q = lapLocal(p);
  if (length(q - vec3(0.0, 0.8, -0.3)) > 3.2) return length(q - vec3(0.0, 0.8, -0.3)) - 3.0;
  float base = sdBox(q - vec3(0.0, 0.065, 0.0), vec3(1.46, 0.045, 0.98)) - 0.02;
  vec3 l = lidLocal(q);
  float lid = sdBox(l - vec3(0.0, 0.0, 0.98), vec3(1.46, 0.025, 0.98)) - 0.02;
  return min(base, lid);
}
// ---- vault door facing +z
float vault(vec3 p){
  if (uP[8] <= 0.0) return 1e5;
  vec3 q = p - vec3(0.0, 3.0, -5.0);
  if (length(q) > 3.6) return length(q) - 3.4;
  vec3 cq = q.xzy;
  float door = sdCyl(cq, 2.6, 0.35);
  float rim = sdCyl(cq - vec3(0.0, 0.0, 0.0), 2.95, 0.22) ; rim = max(rim, -sdCyl(cq, 2.62, 0.5));
  float a = atan(q.y, q.x);
  float bolts = length(vec2(length(q.xy) - 2.25, (fract(a*16.0/TAU) - 0.5)*2.25*TAU/16.0)) - 0.11;
  bolts = max(bolts, abs(q.z - 0.38) - 0.08);
  vec2 wq = q.xy; float wr = length(wq);
  float hub = length(q - vec3(0.0, 0.0, 0.6)) - 0.28;
  float torus = length(vec2(wr - 1.05, q.z - 0.62)) - 0.07;
  float aw = mod(a + 0.3, TAU/3.0) - TAU/6.0;
  float spoke = max(max(abs(wr*sin(aw)) - 0.055, abs(q.z - 0.6) - 0.05), wr - 1.05);
  return min(min(min(door, rim), bolts), min(min(hub, torus), spoke));
}
float flying(vec3 p, out float seed){
  seed = 0.0; if (uP[9] <= 0.0) return 1e5;
  vec3 tgt = vec3(uP[3], 1.0, uP[4]);
  float best = 1e5;
  for (int i = 0; i < 12; i++){
    float fi = float(i);
    float ph = fract(uP[10]*0.55 + fi/12.0);
    vec3 src = vec3(-3.0 + 6.0*h1(fi*7.0), 1.2 + 2.0*h1(fi*3.0), -2.5 - 3.0*h1(fi*5.0));
    vec3 mid = mix(src, tgt, 0.5) + vec3(0.0, 2.2, 0.0);
    vec3 c = mix(mix(src, mid, ph), mix(mid, tgt, ph), ph);
    float s = 0.45*smoothstep(1.0, 0.8, ph)*smoothstep(0.0, 0.1, ph)*uP[9];
    if (s < 0.01) continue;
    vec3 q = (p - c)/s;
    if (length(q) > 1.4){ best = min(best, (length(q) - 1.1)*s); continue; }
    q.xy = rot(ph*9.0 + fi)*q.xy; q.yz = rot(ph*5.0 + fi*2.0)*q.yz;
    float d = coin(q, fi)*s;
    if (d < best){ best = d; seed = fi; }
  }
  return best;
}
vec2 map(vec3 p){
  vec2 r = vec2(p.y, 3.0);
  for (int i = 0; i < 8; i++){ if (uV[i].z <= 0.0) continue; float d = stackD(p, uV[i], uV[8 + i]); if (d < r.x) r = vec2(d, 1.0); }
  r = opU(r, vec2(fieldD(p), 1.0));
  r = opU(r, vec2(laptop(p), 5.0));
  r = opU(r, vec2(vault(p), 6.0));
  float sd; r = opU(r, vec2(flying(p, sd), 1.0));
  return r;
}
vec3 screenCol(vec2 uv){
  // uv: x -1.35..1.35, y 0.08..1.85 (from hinge)
  if (abs(uv.x) > 1.36 || uv.y < 0.1 || uv.y > 1.86) return vec3(0.0);
  float row = floor((uv.y + uTime*0.6*(0.4 + uP[7]))*12.0);
  float len = 0.4 + 1.8*h1(row*3.1);
  float ind = 0.15*floor(h1(row*7.7)*4.0);
  float x = uv.x + 1.25 - ind;
  float on = step(0.0, x)*step(x, len)*step(0.25, fract((uv.y + uTime*0.6*(0.4 + uP[7]))*12.0));
  on *= step(0.18, fract(x*9.0 + h1(row)*3.0));
  vec3 base = mix(vec3(0.25, 1.0, 0.6), vec3(1.0, 0.12, 0.08), uP[7]);
  vec3 bg = mix(vec3(0.01, 0.03, 0.04), vec3(0.12, 0.0, 0.0), uP[7]);
  return (bg + base*on*0.9)*uP[11];
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (id < 1.5){
    float wear = fbm3(p*9.0, 3);
    m.metal = 1.0; m.alb = vec3(1.0, 0.76, 0.33)*(0.9 + 0.12*wear);
    m.rough = 0.12 + 0.1*wear + 0.12*smoothstep(0.6, 0.0, abs(n.y));
  } else if (id < 3.5){
    float nz = fbm3(p*vec3(1.5, 0.0, 1.5), 3);
    m.alb = vec3(0.012); m.rough = 0.05 + 0.06*nz; m.spec = 0.9;
  } else if (id < 5.5){
    vec3 q = lapLocal(p); vec3 l = lidLocal(q);
    m.metal = 0.0; m.alb = vec3(0.26, 0.27, 0.29); m.rough = 0.34; m.spec = 0.8;
    bool lidHit = abs(l.y) < 0.06 && l.z > -0.05;
    if (lidHit && l.y < 0.0){
      float bez = step(abs(l.x), 1.38)*step(0.04, l.z)*step(l.z, 1.9);
      m.metal = 0.0; m.alb = vec3(0.01); m.rough = 0.05; m.spec = 1.0;
      m.emit = screenCol(vec2(l.x, l.z))*bez;
    } else if (!lidHit && q.y > 0.1){
      vec2 kq = q.xz - vec2(0.0, -0.35);
      if (abs(kq.x) < 1.25 && abs(kq.y) < 0.48){
        vec2 kc = fract(kq*vec2(6.5, 6.0)) - 0.5;
        float key = step(max(abs(kc.x), abs(kc.y)), 0.36);
        m.metal = mix(m.metal, 0.0, key); m.alb = mix(m.alb, vec3(0.02), key); m.rough = mix(m.rough, 0.5, key);
        m.emit = mix(vec3(0.0), vec3(1.0, 0.1, 0.05)*0.08*uP[7], key);
      }
      if (abs(q.x) < 0.45 && q.z > 0.3 && q.z < 0.85){ m.rough = 0.15; m.alb = vec3(0.5); }
    }
  } else {
    vec3 q = p - vec3(0.0, 3.0, -5.0);
    float r = length(q.xy);
    m.metal = 0.75; m.alb = vec3(0.62, 0.64, 0.67);
    float brush = noise3(vec3(atan(q.y, q.x)*60.0, r*2.0, 0.0));
    m.rough = 0.3 + 0.12*brush + 0.1*smoothstep(1.2, 2.6, r)*fbm3(q*3.0, 2);
  }
  return m;
}
`;

const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
function V(stacks) {
  const v = []; for (let i = 0; i < 8; i++) { const s = stacks[i]; v[i] = s ? [s.x, s.z, Math.max(0, s.n), 0] : [0, 0, 0, 0]; v[8 + i] = s ? [0, s.y ?? 0, s.seed ?? i, 0] : [0, 0, 0, 0]; }
  return v;
}
function cam(pos, tgt, fov = 34, aper = 0.04) { return { pos, tgt, fov, aper, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
// uP builder
function P(o = {}) {
  return [o.field ?? 0, o.seed ?? 3, o.lap ? 1 : 0, o.lx ?? 0, o.lz ?? 0, o.lyaw ?? 0, o.lid ?? -1.9, o.red ?? 0,
    o.vault ? 1 : 0, o.stream ?? 0, o.st ?? 0, o.scr ?? 1, o.drain ?? 0];
}
const bigNum = (v) => '$' + Math.round(v).toLocaleString('en-US');
function counter(ctx, t, t0, t1, y, v, size = 104) {
  const a = fade(t, t0, t1); if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; shadowText(ctx, bigNum(v), W / 2, y, size, RLKIT.accent, { maxW: 980 }); ctx.restore();
}

// ---------------------------------------------------------------- scenes
RLKIT.scenes.hook = {
  sfx(sc, S) { S('riser', 0.1); S('stamp', T('billion')); S('whooshDown', T('nobody') - 0.2); },
  gl(sc, t, lt) { const k = ease.out(clamp(lt / 7));
    return { cam: cam([1.5 - 1.5 * k, 15 - 3 * k, 24 - 4 * k], [0, 0.5, -3], 36, 0.0), P: P({ field: 1, drain: 0.7 * E(t, T('nobody') - 0.2, T('coin') + 0.6) }) }; },
  ui(ctx, sc, t) {
    const v = 6.3e9 * ease.out(clamp(inv(0.3, T('billion') + 0.3, t)));
    counter(ctx, t, 0.2, sc.T.end + 0.3, 300, v);
    title(ctx, t, T('stole') - 0.1, sc.T.end + 0.3, 'STOLEN', W / 2, 430, 64, { ls: '10px' });
    title(ctx, t, T('nobody') - 0.1, sc.T.end + 0.3, 'nobody touched a coin', W / 2, 1150, 56, { col: '#fff' });
  },
};
RLKIT.scenes.binance = {
  sfx(sc, S) { S('blip', T('Binance')); S('ding', T('biggest')); },
  gl(sc, t, lt) {
    return { cam: cam([-6 + 2.0 * lt / 5, 8.5, 17], [0, 1.5, -2], 36, 0.03), P: P({ field: 1, seed: 11 }) }; },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.3, 'OCT 29, 2026', W / 2, 260, 52, { col: RLKIT.accent, ls: '8px' });
    title(ctx, t, T('Binance') - 0.1, sc.T.end + 0.3, 'BINANCE', W / 2, 370, 120, { ls: '6px' });
    title(ctx, t, T('biggest') - 0.1, sc.T.end + 0.3, "world's biggest crypto app", W / 2, 470, 50, { col: '#ddd' });
  },
};
RLKIT.scenes.vault = {
  sfx(sc, S) { S('stamp', T('vault')); S('blip', T('numbers')); S('ding', T('secret')); },
  gl(sc, t, lt) {
    const k = ease.out(clamp(lt / 6));
    return { cam: cam([0.6 - 1.2 * k, 3.0, 6.5 - 0.8 * k], [0, 3.0, -5], 40, 0.03), P: P({ vault: 1 }) }; },
  ui(ctx, sc, t) {
    stamp(ctx, t, T('vault'), sc.T.end + 0.3, 'NO VAULT', W / 2, 330, { size: 96 });
    title(ctx, t, T('numbers') - 0.1, sc.T.end + 0.3, 'just numbers on computers', W / 2, 1180, 54);
    title(ctx, t, T('secret') - 0.1, sc.T.end + 0.3, '+ secret codes', W / 2, 1260, 54, { col: RLKIT.accent });
  },
};
const LAP = { lap: 1, lx: 0, lz: 0.5, lyaw: 0.0 };
RLKIT.scenes.laptop = {
  sfx(sc, S) { S('buzz', T('gun')); S('ding', T('one laptop')); },
  gl(sc, t, lt) {
    const lid = -0.05 - 1.85 * E(t, T('one laptop') - 0.6, T('one laptop') + 0.6);
    return { cam: cam([2.2 - 0.8 * lt / 4, 3.6, 9.5], [0, 1.0, 0.0], 36, 0.04), P: P({ ...LAP, lid, scr: E(t, T('one laptop'), T('one laptop') + 0.6) }) }; },
  ui(ctx, sc, t) {
    title(ctx, t, T('gun') - 0.1, T('needed') - 0.05, 'NO GUN', W / 2, 330, 110, { col: '#ff6b6b', ls: '6px' });
    title(ctx, t, T('one laptop') - 0.1, sc.T.end + 0.3, 'ONE LAPTOP', W / 2, 330, 110, { col: RLKIT.accent, ls: '6px' });
  },
};
RLKIT.scenes.drain = {
  sfx(sc, S) { S('glitch', T('hacked')); S('whoosh', T('moved') - 0.2); S('riser', T('twenty') - 0.8); S('stamp', T('minutes')); },
  gl(sc, t, lt) {
    const red = E(t, T('hacked'), T('hacked') + 0.3), st = E(t, T('moved') - 0.3, T('moved') + 0.5);
    return { cam: cam([3.2 + 0.4 * Math.sin(lt * 0.4), 3.8, 7.6], [-0.6, 1.5, -1.5], 40, 0.04),
      P: P({ ...LAP, lid: -1.9, red, field: 1, seed: 5, stream: st, st: t, drain: E(t, T('moved'), T('minutes') + 0.5) * 0.85 }) }; },
  ui(ctx, sc, t) {
    stamp(ctx, t, T('hacked'), T('moved'), 'HACKED', W / 2, 330, { size: 92 });
    const k = clamp(inv(T('moved'), T('minutes') + 0.3, t)), mins = Math.floor(20 * k), secs = Math.floor((20 * k * 60) % 60);
    const a = fade(t, T('moved') - 0.1, sc.T.end + 0.3);
    if (a > 0) { ctx.save(); ctx.globalAlpha *= a; card(ctx, W / 2, 330, 520, 170, 1);
      shadowText(ctx, String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0'), W / 2, 330, 110, '#ff6b6b', { font: 'Inter' }); ctx.restore(); }
    title(ctx, t, T('Most') - 0.1, sc.T.end + 0.3, 'most of it gone in', W / 2, 200, 46);
  },
};
RLKIT.scenes.fbi = {
  sfx(sc, S) { S('stamp', T('North Korea')); },
  gl(sc, t, lt) {
    return { cam: cam([-2.4 + 0.8 * lt / 3, 2.6, 7.6], [0, 1.1, 0.0], 34, 0.05), P: P({ ...LAP, lid: -1.9, red: 1, scr: 1.2 }) }; },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.3, 'THE FBI SAYS', W / 2, 270, 60, { ls: '6px' });
    stamp(ctx, t, T('North Korea'), sc.T.end + 0.3, 'NORTH KOREA', W / 2, 410, { size: 92, rot: -0.04 });
  },
};
RLKIT.scenes.outro = {
  sfx(sc, S) { S('riser', T('ever') - 0.6); S('stamp', T('ever')); S('blip', T('keyboard')); },
  gl(sc, t, lt) { const k = ease.out(clamp(lt / 5));
    return { cam: cam([0.5, 1.4 + 3.5 * k, 3.4 + 5.5 * k], [0, 0.8, 0], 36, 0.03), P: P({ ...LAP, lid: -1.9, red: 1, field: 1, seed: 5, drain: 0.85 }) }; },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.2, DURATION + 1, 'BIGGEST CRYPTO', W / 2, 270, 88, { ls: '4px' });
    title(ctx, t, T('ever') - 0.1, DURATION + 1, 'THEFT EVER', W / 2, 390, 110, { col: '#ff6b6b', ls: '4px' });
  },
};
