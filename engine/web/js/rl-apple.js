// Real kit: "Your Apples Are Waxed (Here's Why)" (shorts/apple-wax). A glossy red apple (streaks, lenticels, stem) on a
// soft mint studio sweep. Wax gloss is a parameter: dull after the wash rollers, shiny after the wax drop.
// Extras: water beads, spinning brush rollers with spray, falling amber wax drops, a palm leaf, a tiny lac bug.
'use strict';
RLKIT.accent = '#ffd166';
RLKIT.spp = 12;
RLKIT.expo = 1.0;
RLKIT.look = { bloom: 0.38, vig: 0.28, grain: 0.016, sat: 1.1 };

RLKIT.glsl = `
#define MAXT 60.0
#define STEPS 200
// uV[0..1] wax drops (x, y, z, r); uV[2] bug (x, y, z, s); uV[3] leaf (x, y, z, on); uV[8..13] extra apples (x, y, z, on)
// uP: 0 gloss (0 dull .. 1 waxed), 1 rollers on, 2 spray, 3 time, 4 beads, 5 apple spin, 6 shine sweep, 7 main apple on
const int NLIGHT = 2;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  if (i == 0){ L = normalize(vec3(-0.5, 0.8, 0.45)); col = vec3(2.7, 2.6, 2.45); dist = 40.0; soft = 7.0; }
  else { L = normalize(vec3(0.7, 0.35, -0.55)); col = vec3(1.0, 1.05, 1.15); dist = 40.0; soft = 9.0; }
}
vec3 ambient(vec3 n){ return mix(vec3(0.10, 0.13, 0.12), vec3(0.28, 0.34, 0.32), 0.5 + 0.5*n.y); }
float box2(vec2 q, vec2 b, float s){ vec2 d = abs(q) - b; return 1.0 - smoothstep(-s, s, max(d.x, d.y)); }
float softbox(vec3 d, vec3 c, vec2 size, float s){
  float k = dot(d, c); if (k <= 0.0) return 0.0;
  vec3 r = normalize(cross(abs(c.y) > 0.9 ? vec3(0.0,0.0,1.0) : vec3(0.0,1.0,0.0), c)); vec3 u = cross(c, r);
  return box2(vec2(dot(d, r), dot(d, u))/k, size, s);
}
vec3 env(vec3 d){
  vec3 c = mix(vec3(0.42, 0.55, 0.5), vec3(0.7, 0.8, 0.76), smoothstep(-0.3, 0.7, d.y));
  if (BOUNCE == 1){
    c += vec3(5.0)*softbox(d, normalize(vec3(-0.5, 0.8, 0.45)), vec2(0.35, 0.25), 0.05);
    c += vec3(2.0)*softbox(d, normalize(vec3(0.8, 0.3, -0.4)), vec2(0.1, 0.5), 0.03);
  }
  return c;
}
float sdEll(vec3 p, vec3 r){ float k0 = length(p/r), k1 = length(p/(r*r)); return k0*(k0 - 1.0)/k1; }
float sdCap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba)/dot(ba, ba), 0.0, 1.0); return length(pa - ba*h) - r; }
float apple(vec3 q){
  float r = length(q.xz), a = atan(q.z, q.x);
  float d = length(vec3(q.x, q.y*1.1, q.z)) - 0.5;
  d += 0.16*exp(-r*r*22.0)*smoothstep(0.0, 0.3, q.y);
  d += 0.08*exp(-r*r*30.0)*smoothstep(0.0, -0.3, q.y);
  d += 0.018*cos(a*5.0)*smoothstep(0.0, -0.45, q.y);
  d = d*0.8;
  float stem = sdCap(q, vec3(0.0, 0.3, 0.0), vec3(0.05, 0.62, 0.02), 0.018);
  return min(d, stem);
}
vec3 appleLocal(vec3 p, vec3 c){ vec3 q = p - c; q.xz = rot(uP[5])*q.xz; return q; }
float rollers(vec3 p){
  if (uP[1] <= 0.0) return 1e5;
  vec3 q = p; float best = 1e5;
  for (int i = -1; i <= 1; i++){
    vec3 rq = q - vec3(0.0, 0.13, float(i)*0.3);
    best = min(best, sdCyl(rq.yxz, 0.13 + 0.01*noise3(vec3(rq.x*40.0, atan(rq.y, rq.z)*8.0, 0.0)), 1.6));
  }
  return best;
}
float spray(vec3 p){
  if (uP[2] <= 0.0) return 1e5;
  float best = 1e5;
  for (int i = 0; i < 18; i++){
    float fi = float(i);
    float ph = fract(uP[3]*0.9 + h1(fi*3.1));
    vec3 c = vec3((h1(fi*5.3) - 0.5)*1.4, 1.8 - ph*1.6, (h1(fi*7.7) - 0.5)*0.9);
    best = min(best, sdEll(p - c, vec3(0.018, 0.035, 0.018)));
  }
  return best;
}
float beads(vec3 q){
  if (uP[4] <= 0.0) return 1e5;
  vec3 n = normalize(q);
  vec3 c = floor(n*7.0);
  float best = 1e5;
  for (int i = 0; i < 2; i++){
    vec3 cc = c + float(i)*0.5;
    vec3 o = normalize(cc/7.0 + (vec3(h3(ivec3(cc*2.0)), h3(ivec3(cc*2.0) + ivec3(4,1,2)), h3(ivec3(cc*2.0) + ivec3(9,3,5))) - 0.5)*0.1);
    if (h3(ivec3(cc*2.0) + ivec3(2,7,1)) > 0.55) continue;
    float br = (0.012 + 0.018*h3(ivec3(cc*2.0) + ivec3(6,6,6)))*uP[4];
    best = min(best, length(q - o*0.49) - br);
  }
  return best;
}
float bug(vec3 p){
  vec4 b = uV[2]; if (b.w <= 0.0) return 1e5;
  vec3 q = (p - b.xyz)/b.w;
  float body = sdEll(q, vec3(0.6, 0.38, 0.9));
  float head = length(q - vec3(0.0, 0.0, 0.85)) - 0.32;
  float legs = 1e5;
  for (int i = 0; i < 3; i++){ float z = -0.4 + 0.4*float(i); vec3 lq = q; lq.x = abs(lq.x);
    legs = min(legs, sdCap(lq, vec3(0.4, -0.1, z), vec3(0.95, -0.45, z + 0.15*sin(uP[3]*12.0 + float(i))), 0.06)); }
  return min(min(body, head), legs)*b.w;
}
float leaf(vec3 p){
  vec4 l = uV[3]; if (l.w <= 0.0) return 1e5;
  vec3 q = p - l.xyz; q.xz = rot(0.5)*q.xz; q.xy = rot(-0.35)*q.xy;
  float bend = 0.18*q.x*q.x;
  return sdEll(vec3(q.x, q.y - bend, q.z), vec3(0.5, 0.01, 0.14))*0.8;
}
float drops(vec3 p){
  float best = 1e5;
  for (int i = 0; i < 2; i++){ vec4 d = uV[i]; if (d.w <= 0.0) continue; vec3 q = p - d.xyz;
    best = min(best, smin(length(q) - d.w, sdEll(q - vec3(0.0, d.w*0.9, 0.0), vec3(d.w*0.5, d.w*1.3, d.w*0.5)), d.w*0.5)); }
  return best;
}
vec2 map(vec3 p){
  vec2 r = vec2(p.y, 1.0);
  if (uP[7] > 0.0){
    vec3 q = appleLocal(p, vec3(0.0, uP[1] > 0.0 ? 0.71 : 0.45, 0.0));
    r = opU(r, vec2(apple(q), 2.0));
    r = opU(r, vec2(beads(q), 3.0));
  }
  for (int i = 8; i < 14; i++){ vec4 a = uV[i]; if (a.w <= 0.0) continue; vec3 q = p - a.xyz; q.xz = rot(float(i)*1.3)*q.xz; float d = apple(q); if (d < r.x) r = vec2(d, 2.0 + 0.01*float(i)); }
  r = opU(r, vec2(rollers(p), 4.0));
  r = opU(r, vec2(spray(p), 3.0));
  r = opU(r, vec2(drops(p), 5.0));
  r = opU(r, vec2(bug(p), 6.0));
  r = opU(r, vec2(leaf(p), 7.0));
  return r;
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (id < 1.5){
    m.alb = vec3(0.52, 0.66, 0.6)*(0.95 + 0.05*fbm3(p*3.0, 2)); m.rough = 0.6; m.spec = 0.5;
  } else if (id < 2.5){
    vec3 c = vec3(0.0, uP[1] > 0.0 ? 0.71 : 0.45, 0.0);
    vec3 q = id > 2.05 ? p : appleLocal(p, c);
    if (id > 2.05){ int i = int((id - 2.0)*100.0 + 0.5); q = p - uV[i].xyz; q.xz = rot(float(i)*1.3)*q.xz; }
    float rr = length(q.xz), a = atan(q.z, q.x);
    if (q.y > 0.3 && rr < 0.06){ m.alb = vec3(0.22, 0.14, 0.06); m.rough = 0.7; return m; }
    float streak = fbm3(vec3(a*3.0, q.y*14.0, 0.0), 4);
    float sun = smoothstep(-0.1, 0.5, dot(normalize(q), normalize(vec3(-0.6, 0.3, 0.5))));
    vec3 red = mix(vec3(0.42, 0.03, 0.03), vec3(0.62, 0.06, 0.04), streak);
    vec3 yel = vec3(0.75, 0.55, 0.12);
    m.alb = mix(yel, red, clamp(0.55 + 0.6*sun + 0.4*(streak - 0.5), 0.0, 1.0));
    m.alb = mix(m.alb, vec3(0.6, 0.6, 0.25), smoothstep(0.12, 0.0, rr)*step(0.0, q.y)*0.7);
    vec2 lc = vec2(a*9.0, q.y*22.0); ivec2 li = ivec2(floor(lc)); vec2 lo = (vec2(h2(li), h2(li + ivec2(7, 3))) - 0.5)*0.6;
    float len = smoothstep(0.03, 0.0, length(fract(lc) - 0.5 - lo) - 0.05)*step(0.45, h2(li + ivec2(3, 11)));
    m.alb = mix(m.alb, vec3(0.85, 0.75, 0.45), len*0.6);
    float g = uP[0];
    m.rough = mix(0.55, 0.07, g) + 0.04*fbm3(q*30.0, 2); m.spec = mix(0.6, 1.0, g);
    m.sss = 0.25; m.sssCol = vec3(1.0, 0.4, 0.3);
    float sweep = smoothstep(0.035, 0.0, abs(q.x + q.y*0.4 - (uP[6]*2.4 - 1.2)))*pow(1.0 - max(dot(n, -rd), 0.0), 1.5)*smoothstep(-0.1, 0.25, q.y);
    m.emit = vec3(1.0, 0.95, 0.85)*sweep*0.5*step(0.01, uP[6])*step(uP[6], 0.99);
  } else if (id < 3.5){
    m.alb = vec3(0.9, 0.95, 1.0); m.rough = 0.02; m.spec = 1.0;
  } else if (id < 4.5){
    float a = atan(p.y - 0.13, p.z - floor(p.z/0.3 + 0.5)*0.3) + uP[3]*6.0;
    float bris = step(0.5, fract(a*5.0/TAU + p.x*2.0));
    m.alb = mix(vec3(0.12, 0.35, 0.8), vec3(0.85, 0.9, 0.95), bris); m.rough = 0.7;
  } else if (id < 5.5){
    m.alb = vec3(1.0, 0.72, 0.3); m.rough = 0.03; m.spec = 1.0; m.sss = 0.6; m.sssCol = vec3(1.0, 0.6, 0.2);
    m.emit = vec3(0.4, 0.22, 0.05)*0.4;
  } else if (id < 6.5){
    m.alb = vec3(0.45, 0.08, 0.04); m.rough = 0.25; m.spec = 0.9;
  } else {
    vec3 q = p - uV[3].xyz; q.xz = rot(0.5)*q.xz;
    float vein = smoothstep(0.012, 0.0, abs(q.z)) + 0.5*smoothstep(0.01, 0.0, abs(fract(q.x*7.0 - abs(q.z)*3.0) - 0.5) - 0.0)*0.2;
    m.alb = mix(vec3(0.08, 0.32, 0.08), vec3(0.4, 0.6, 0.25), vein); m.rough = 0.35; m.sss = 0.6; m.sssCol = vec3(0.5, 1.0, 0.3);
  }
  return m;
}
`;

const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
function cam(pos, tgt, fov = 34, aper = 0.03) { return { pos, tgt, fov, aper, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const P = (o = {}, t = 0) => [o.gloss ?? 1, o.rollers ? 1 : 0, o.spray ?? 0, t, o.beads ?? 0, o.spin ?? t * 0.25, o.sweep ?? 0, o.apple ?? 1];
function V(o = {}) {
  const v = []; for (let i = 0; i < 16; i++) v[i] = [0, 0, 0, 0];
  (o.drops || []).forEach((d, i) => { v[i] = d; });
  if (o.bug) v[2] = o.bug; if (o.leaf) v[3] = o.leaf;
  (o.pile || []).forEach((a, i) => { v[8 + i] = a; });
  return v;
}
const AP = [0, 0.45, 0];

// ---------------------------------------------------------------- scenes
RLKIT.scenes.hook = {
  sfx(sc, S) { S('stamp', T('waxed')); S('blip', T('panic')); },
  gl(sc, t, lt) { const k = ease.out(clamp(lt / 4));
    return { cam: cam([0.8 - 0.8 * k, 1.1, 3.8 - 0.4 * k], [0, 0.62, 0], 34, 0.03), P: P({ sweep: clamp(inv(T('waxed') - 0.3, T('waxed') + 0.6, t)) }, t), V: V() }; },
  ui(ctx, sc, t) {
    title(ctx, t, 0.2, sc.T.end + 0.3, 'THIS APPLE', W / 2, 280, 80, { ls: '6px' });
    stamp(ctx, t, T('waxed'), sc.T.end + 0.3, 'WAXED', W / 2, 410, { size: 110 });
    title(ctx, t, T('panic') - 0.1, sc.T.end + 0.3, "(don't panic)", W / 2, 1180, 56);
  },
};
RLKIT.scenes.natural = {
  sfx(sc, S) { S('ding', T('own wax')); S('blip', T('water in')); S('stamp', T('crunchy')); },
  gl(sc, t, lt) {
    return { cam: cam([-0.4 + 0.3 * lt / 6, 0.9, 2.6], [0, 0.6, 0], 34, 0.025), P: P({ gloss: 0.75, beads: E(t, T('water in') - 0.3, T('water in') + 0.4) }, t), V: V() }; },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.3, 'APPLES MAKE', W / 2, 270, 70, { ls: '4px' });
    title(ctx, t, T('own wax') - 0.1, sc.T.end + 0.3, 'THEIR OWN WAX', W / 2, 370, 90, { col: RLKIT.accent, ls: '3px' });
    title(ctx, t, T('water in') - 0.1, sc.T.end + 0.3, 'keeps water in', W / 2, 1150, 56);
    title(ctx, t, T('crunchy') - 0.1, sc.T.end + 0.3, '= CRUNCHY', W / 2, 1230, 66, { col: '#ffd166' });
  },
};
RLKIT.scenes.wash = {
  sfx(sc, S) { S('whoosh', T('washed') - 0.2); S('whoosh', T('brushed') - 0.2); S('stamp', T('scrubs off')); },
  gl(sc, t, lt) {
    const g = 1 - E(t, T('scrubs off') - 0.3, T('scrubs off') + 0.6);
    return { cam: cam([1.6, 1.6, 3.2], [0, 0.65, 0], 36, 0.03), P: P({ rollers: 1, gloss: g * 0.85, spray: 1, spin: t * 1.6 }, t), V: V() }; },
  ui(ctx, sc, t) {
    title(ctx, t, T('washed') - 0.1, sc.T.end + 0.3, 'WASHED', W / 2, 270, 84, { ls: '6px' });
    title(ctx, t, T('brushed') - 0.1, sc.T.end + 0.3, '+ BRUSHED', W / 2, 370, 84, { col: '#7fb8ff', ls: '6px' });
    title(ctx, t, T('scrubs off') - 0.1, sc.T.end + 0.3, 'most of the wax: gone', W / 2, 1180, 56, { col: '#ff8a8a' });
  },
};
RLKIT.scenes.back = {
  sfx(sc, S) { S('blip', T('thin layer') - 0.4); S('ding', T('thin layer') + 0.3); },
  gl(sc, t, lt) {
    const fall = clamp(inv(sc.T.at + 0.1, T('thin layer') + 0.2, t)), y = 2.0 - 1.1 * fall * fall;
    const hit = t > T('thin layer') + 0.2;
    return { cam: cam([0.3, 1.1, 3.4], [0, 0.85, 0], 34, 0.03),
      P: P({ gloss: E(t, T('thin layer') + 0.1, T('thin layer') + 0.9) * 0.95, sweep: clamp(inv(T('thin layer') + 0.2, T('thin layer') + 1.2, t)) }, t),
      V: V({ drops: hit ? [] : [[0.02, y, 0.02, 0.05]] }) }; },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.3, 'SO PACKERS ADD', W / 2, 270, 70, { ls: '4px' });
    title(ctx, t, T('thin layer') - 0.1, sc.T.end + 0.3, 'A THIN LAYER BACK', W / 2, 370, 84, { col: '#ffd166', ls: '2px', maxW: 1000 });
  },
};
RLKIT.scenes.source = {
  sfx(sc, S) { S('ding', T('palm leaves')); S('stamp', T('bug')); },
  gl(sc, t, lt) {
    const lf = E(t, T('palm leaves') - 0.3, T('palm leaves') + 0.3), bg = E(t, T('bug') - 0.4, T('bug') + 0.2);
    const ang = 0.5 + t * 0.5, by = 0.45 + 0.48 * Math.cos(0.6);
    return { cam: cam([0.2, 1.1, 3.2], [-0.1, 0.55, 0], 34, 0.03), P: P({ gloss: 1, spin: 0 }, t),
      V: V({ leaf: [-0.32, 0.05 + 0.5 * (1 - lf), 0.7, lf > 0.01 ? 1 : 0], bug: [0.47 * Math.sin(0.6) * Math.cos(ang) * 0 + 0.2, by + 0.02, 0.38, 0.045 * bg] }) }; },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.3, 'MADE FROM…', W / 2, 270, 76, { ls: '4px' });
    title(ctx, t, T('palm leaves') - 0.1, sc.T.end + 0.3, 'palm leaves', W / 2, 380, 70, { col: '#5fd35f' });
    title(ctx, t, T('bug') - 0.15, sc.T.end + 0.3, 'or a tiny bug', W / 2, 475, 70, { col: '#ff6b6b' });
    const p = project([0.2, 0.45 + 0.48 * Math.cos(0.6) + 0.02, 0.38]);
    callout(ctx, t, T('bug') - 0.1, sc.T.end + 0.3, 'lac bug', 250, p[1] - 90, p[0] - 5, p[1] - 10, { size: 40, sub: 'makes shellac', subCol: '#ffd166' });
  },
};
RLKIT.scenes.drops = {
  sfx(sc, S) { S('ding', T('safe')); S('blip', T('one or two')); S('blip', T('drops')); },
  gl(sc, t, lt) {
    const f1 = clamp(inv(T('one or two') - 0.4, T('one or two') + 0.6, t)), f2 = clamp(inv(T('two') - 0.2, T('drops') + 0.5, t));
    const d = []; if (f1 > 0 && f1 < 1) d.push([-0.1, 2.0 - 1.1 * f1 * f1, 0.05, 0.05]); else d.push([0, 0, 0, 0]);
    if (f2 > 0 && f2 < 1) d.push([0.12, 2.0 - 1.1 * f2 * f2, -0.05, 0.05]);
    return { cam: cam([-0.3, 1.2, 3.6], [0, 0.9, 0], 34, 0.03), P: P({ gloss: 1 }, t), V: V({ drops: d }) }; },
  ui(ctx, sc, t) {
    title(ctx, t, T('safe') - 0.1, sc.T.end + 0.3, 'SAFE TO EAT', W / 2, 270, 84, { col: '#8fe28f', ls: '4px' });
    title(ctx, t, T('one or two') - 0.1, sc.T.end + 0.3, '1–2 DROPS', W / 2, 380, 110, { col: '#ffd166' });
    title(ctx, t, T('per apple') - 0.1, sc.T.end + 0.3, 'per apple', W / 2, 480, 56);
  },
};
const PILE = [[-0.5, 0.45, 0.3, 1], [0.5, 0.45, 0.3, 1], [-1.0, 0.45, -0.55, 1], [0.0, 0.45, -0.55, 1], [1.0, 0.45, -0.55, 1], [-0.5, 1.18, -0.2, 1]];
RLKIT.scenes.outro = {
  sfx(sc, S) { S('ding', T('shine')); S('stamp', T('polished')); },
  gl(sc, t, lt) { const k = ease.out(clamp(lt / 5));
    return { cam: cam([0.6 * Math.sin(lt * 0.2), 2.2 + 0.3 * k, 6.8 + 0.6 * k], [0, 0.7, -0.1], 34, 0.04), P: P({ gloss: 1, apple: 0, sweep: clamp(inv(T('polished') - 0.2, T('polished') + 0.8, t)) }, t), V: V({ pile: PILE }) }; },
  ui(ctx, sc, t) {
    title(ctx, t, T('shine') - 0.1, DURATION + 1, 'WHY STORE APPLES SHINE', W / 2, 270, 64, { ls: '2px', maxW: 1000 });
    stamp(ctx, t, T('polished'), DURATION + 1, 'POLISHED', W / 2, 420, { size: 104, col: '#ffd166', rot: -0.05 });
  },
};
