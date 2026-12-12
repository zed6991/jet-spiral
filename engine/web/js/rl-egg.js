// Real kit: "Why America Refrigerates Eggs (and Europe Doesn't)" (shorts/egg-fridge). Translucent eggshells (SSS,
// speckles, pores) in cardboard cups, lit either as a cold fridge (blue-white, frosty) or a warm kitchen counter
// (walnut, window light), or split down the middle. The cuticle "coat" is a cyan fresnel glow; germs are small rods;
// washing is a cloud of real thin-film soap bubbles.
'use strict';
RLKIT.accent = '#ffd166';
RLKIT.spp = 12;
RLKIT.expo = 1.0;
RLKIT.look = { bloom: 0.42, vig: 0.32, grain: 0.018, sat: 1.08 };

RLKIT.glsl = `
#define MAXT 60.0
#define STEPS 200
// uV[0..3] eggs (x, z, brown, on); uV[4..11] germs (x, y, z, size)
// uP: 0 warm (0 fridge, 1 kitchen), 1 coat, 2 frost, 3 bubbles, 4 time, 5 split, 6 germ glow, 7 cup on
const int NLIGHT = 2;
float warmAt(vec3 p){ return uP[5] > 0.5 ? smoothstep(-0.4, 0.4, p.x) : uP[0]; }
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  float w = warmAt(p);
  if (i == 0){ L = normalize(mix(vec3(0.15, 1.0, 0.35), vec3(-0.7, 0.55, 0.45), w)); col = mix(vec3(1.9, 2.3, 2.9), vec3(3.2, 2.5, 1.7), w); dist = 40.0; soft = mix(4.0, 7.0, w); }
  else { L = normalize(vec3(0.6, 0.3, -0.5)); col = mix(vec3(0.5, 0.6, 0.8), vec3(0.6, 0.45, 0.35), w); dist = 40.0; soft = 6.0; }
}
vec3 ambient(vec3 n){ float w = uP[5] > 0.5 ? 0.5 : uP[0]; return mix(vec3(0.12, 0.15, 0.2), vec3(0.08, 0.06, 0.045), w)*(0.6 + 0.4*n.y); }
vec3 env(vec3 d){
  float w = uP[5] > 0.5 ? smoothstep(-0.3, 0.3, d.x) : uP[0];
  vec3 cold = mix(vec3(0.35, 0.45, 0.6), vec3(0.85, 0.92, 1.0), smoothstep(-0.2, 0.8, d.y));
  cold += vec3(1.5, 1.8, 2.2)*smoothstep(0.85, 0.95, d.y);
  vec3 warm = mix(vec3(0.04, 0.03, 0.02), vec3(0.12, 0.08, 0.05), smoothstep(-0.2, 0.6, d.y));
  for (int i = 0; i < 9; i++){
    float fi = float(i);
    vec3 bd = normalize(vec3((h1(fi*3.0)*2.0-1.0)*1.2, h1(fi*3.0+1.0)*0.4 + 0.08, -1.0));
    warm += vec3(1.0, 0.62, 0.3)*smoothstep(0.9988, 0.9992, dot(d, bd))*0.5*(0.3 + h1(fi + 30.0));
  }
  if (BOUNCE == 1) warm += vec3(3.0, 2.4, 1.6)*smoothstep(0.6, 0.75, dot(d, normalize(vec3(-0.7, 0.55, 0.45))));
  return mix(cold*0.9, warm, w);
}
float sdEll(vec3 p, vec3 r){ float k0 = length(p/r), k1 = length(p/(r*r)); return k0*(k0 - 1.0)/k1; }
float sdCap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba)/dot(ba, ba), 0.0, 1.0); return length(pa - ba*h) - r; }
const float EY = 0.64;
float egg(vec3 q){
  vec3 s = q; s.xz *= 1.0 + 0.13*clamp(q.y/0.68, -1.0, 1.0);
  return sdEll(s, vec3(0.46, 0.66, 0.46))*0.92;
}
float cup(vec3 q){
  if (uP[7] <= 0.0) return 1e5;
  float outer = sdRCyl(q - vec3(0.0, 0.12, 0.0), 0.5, 0.14, 0.04);
  float inner = length(q - vec3(0.0, 0.62, 0.0)) - 0.6;
  return max(outer, -inner);
}
float bubbles(vec3 p, out vec3 bc){
  bc = vec3(0.0); if (uP[3] <= 0.0) return 1e5;
  float best = 1e5;
  for (int i = 0; i < 14; i++){
    float fi = float(i);
    float a = fi*2.39996 + uP[4]*(0.25 + 0.2*h1(fi));
    float y = 0.15 + 1.5*fract(h1(fi*3.7) + uP[4]*0.08*(0.5 + h1(fi*1.3)));
    float r = 0.62 + 0.25*h1(fi*5.1);
    vec3 c = vec3(cos(a)*r + uV[0].x, y, sin(a)*r + uV[0].y);
    float rad = (0.05 + 0.13*h1(fi*9.3))*uP[3];
    float d = length(p - c) - rad;
    if (d < best){ best = d; bc = c; }
  }
  return best;
}
float germs(vec3 p){
  float best = 1e5;
  for (int i = 4; i < 12; i++){
    vec4 g = uV[i]; if (g.w <= 0.0) continue;
    vec3 q = p - g.xyz; float a = float(i)*1.7 + uP[4]*1.3;
    vec3 ax = normalize(vec3(cos(a), sin(a*0.7), sin(a)));
    best = min(best, sdCap(q, -ax*g.w, ax*g.w, g.w*0.45));
  }
  return best;
}
vec2 map(vec3 p){
  float w = uP[5] > 0.5 ? 0.5 : uP[0];
  vec2 r = vec2(p.y, 1.0);
  for (int i = 0; i < 4; i++){
    if (uV[i].w <= 0.0) continue;
    vec3 q = p - vec3(uV[i].x, EY, uV[i].y);
    if (length(q) > 1.0){ r.x = min(r.x, length(q) - 0.8); continue; }
    float d = egg(q); if (d < r.x) r = vec2(d, 10.0 + float(i));
    float c = cup(p - vec3(uV[i].x, 0.0, uV[i].y)); if (c < r.x) r = vec2(c, 3.0);
  }
  vec3 bc; r = opU(r, vec2(bubbles(p, bc), 4.0));
  r = opU(r, vec2(germs(p), 5.0));
  return r;
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  float w = warmAt(p);
  if (id < 1.5){
    // fridge: frosted white plastic shelf / kitchen: walnut counter
    vec3 wp = p*vec3(0.4, 1.0, 2.2);
    float g = fbm3(vec3(wp.x*0.6, 0.0, wp.z) + vec3(0.0, 0.0, fbm3(p*0.3, 2)*3.0), 4);
    vec3 wood = mix(vec3(0.07,0.038,0.02), vec3(0.22,0.12,0.06), 0.5 + 0.5*sin(g*24.0));
    vec3 plast = vec3(0.82, 0.86, 0.9)*(0.95 + 0.05*fbm3(p*4.0, 2));
    m.alb = mix(plast, wood, w); m.rough = mix(0.12, 0.3, w); m.spec = 0.9;
    float frost = uP[2]*(1.0 - w)*smoothstep(0.45, 0.75, fbm3(p*7.0, 4));
    m.alb = mix(m.alb, vec3(0.95, 0.98, 1.0), frost); m.rough = mix(m.rough, 0.7, frost);
  } else if (id < 3.5){
    float nz = fbm3(p*30.0, 3);
    m.alb = mix(vec3(0.55, 0.5, 0.42), vec3(0.62, 0.58, 0.5), nz); m.rough = 0.9; m.spec = 0.3;
  } else if (id < 4.5){
    vec3 bc; bubbles(p, bc);
    float th = 350.0 + 500.0*fbm3((p - bc)*8.0 + vec3(0.0, uP[4]*0.4, 0.0), 3) + 250.0*(p.y - bc.y)*-5.0;
    m.film = max(th, 120.0); m.alb = vec3(1.0); m.spec = 1.0;
  } else if (id < 5.5){
    m.alb = vec3(0.35, 0.9, 0.45); m.rough = 0.3; m.sss = 0.8; m.sssCol = vec3(0.4, 1.0, 0.5);
    m.emit = vec3(0.15, 0.7, 0.25)*uP[6];
  } else {
    int i = int(id - 10.0 + 0.5);
    vec3 q = p - vec3(uV[i].x, EY, uV[i].y);
    float br = uV[i].z;
    float sp = smoothstep(0.62, 0.78, fbm3(q*26.0, 3));
    vec3 white = vec3(0.93, 0.9, 0.84), brown = vec3(0.62, 0.38, 0.22);
    m.alb = mix(white, brown, br)*(0.94 + 0.08*fbm3(q*60.0, 2));
    m.alb = mix(m.alb, m.alb*0.7, sp*br);
    m.rough = 0.45 - 0.2*uP[1]; m.spec = 0.6 + 0.4*uP[1];
    m.sss = 0.7; m.sssCol = mix(vec3(1.0, 0.85, 0.6), vec3(1.0, 0.55, 0.3), br);
    float fr = pow(1.0 - max(dot(n, -rd), 0.0), 2.5);
    m.emit = vec3(0.3, 0.85, 1.0)*fr*uP[1]*1.4;
    float frost = uP[2]*(1.0 - w)*smoothstep(0.55, 0.8, fbm3(q*18.0, 3));
    m.alb = mix(m.alb, vec3(0.95, 0.98, 1.0), frost*0.6);
  }
  return m;
}
`;

const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const EY = 0.64;
function cam(pos, tgt, fov = 34, aper = 0.05) { return { pos, tgt, fov, aper, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
// eggs [{x, z, brown}], germs [{x,y,z,s}]
function V(eggs, germs = []) {
  const v = []; for (let i = 0; i < 4; i++) { const e = eggs[i]; v[i] = e ? [e.x, e.z, e.brown ? 1 : 0, 1] : [0, 0, 0, 0]; }
  for (let i = 0; i < 8; i++) { const g = germs[i]; v[4 + i] = g ? [g.x, g.y, g.z, g.s ?? 0.05] : [0, 0, 0, 0]; }
  return v;
}
const P = (o = {}, t = 0) => [o.warm ?? 0, o.coat ?? 0, o.frost ?? 0, o.bub ?? 0, t, o.split ? 1 : 0, o.gg ?? 0.6, o.cup ?? 1];
// germs drifting around an egg; r < 0.5 means inside the shell
function swarm(t, cx, cz, r, n = 8, bounce = 0) {
  const g = []; for (let i = 0; i < n; i++) {
    const a = i * 2.4 + t * (0.3 + 0.05 * i), y = EY + 0.55 * Math.sin(i * 1.7 + t * 0.4);
    const rr = r + bounce * 0.08 * Math.abs(Math.sin(t * 3 + i));
    g.push({ x: cx + Math.cos(a) * rr * Math.cos(y - EY), y, z: cz + Math.sin(a) * rr * Math.cos(y - EY), s: 0.045 });
  }
  return g;
}
const US = { x: 0, z: 0 }, EU = { x: 0, z: 0, brown: true };

// ---------------------------------------------------------------- scenes
RLKIT.scenes.hook = {
  sfx(sc, S) { S('ding', T('fridge')); },
  gl(sc, t, lt) { const k = ease.out(clamp(lt / 4));
    return { cam: cam([0.9 - 0.4 * k, 1.7, 4.9 - 0.5 * k], [0, 0.85, 0], 34, 0.05), P: P({ frost: 1 }, t), V: V([US, { x: -1.15, z: -0.6 }, { x: 1.15, z: -0.6 }]) }; },
  ui(ctx, sc, t) {
    title(ctx, t, 0.2, sc.T.end + 0.3, 'AMERICA', W / 2, 280, 84, { ls: '4px' });
    title(ctx, t, T('fridge') - 0.1, sc.T.end + 0.3, 'in the fridge', W / 2, 390, 60, { col: '#9fdcff' });
  },
};
RLKIT.scenes.europe = {
  sfx(sc, S) { S('ding', T('counter')); },
  gl(sc, t, lt) { const k = ease.out(clamp(lt / 4));
    return { cam: cam([-0.9 + 0.4 * k, 1.7, 4.9 - 0.5 * k], [0, 0.85, 0], 34, 0.05), P: P({ warm: 1, cup: 0 }, t), V: V([EU, { x: -1.15, z: -0.6, brown: true }, { x: 1.15, z: -0.6, brown: true }]) }; },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.3, 'EUROPE', W / 2, 280, 84, { ls: '4px' });
    title(ctx, t, T('counter') - 0.1, sc.T.end + 0.3, 'on the counter', W / 2, 390, 60, { col: RLKIT.accent });
  },
};
RLKIT.scenes.neither = {
  sfx(sc, S) { S('buzz', T('wrong')); S('stamp', T('Neither')); },
  gl(sc, t, lt) {
    return { cam: cam([0, 1.7, 6.4 - 0.2 * lt / 3], [0, 0.9, 0], 34, 0.04), P: P({ split: 1, frost: 0.6 }, t), V: V([{ x: -0.56, z: 0 }, { x: 0.56, z: 0, brown: true }]) }; },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, T('Neither') - 0.05, "WHO'S WRONG?", W / 2, 300, 96, { ls: '4px' });
    stamp(ctx, t, T('Neither'), sc.T.end + 0.3, 'NEITHER', W / 2, 330, { size: 110, col: RLKIT.accent, rot: -0.05 });
  },
};
RLKIT.scenes.coat = {
  sfx(sc, S) { S('riser', T('invisible') - 0.5); S('ding', T('coat')); S('blip', T('germs')); },
  gl(sc, t, lt) {
    const coat = E(t, T('invisible') - 0.2, T('coat') + 0.3);
    return { cam: cam([0.5 * Math.sin(lt * 0.3), 1.3, 3.5], [0, 0.88, 0], 34, 0.04), P: P({ coat, warm: 0.5 }, t),
      V: V([US], t > T('germs') - 0.4 ? swarm(t, 0, 0, 0.66, 8, 1) : []) }; },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.3, 'EVERY EGG HAS', W / 2, 270, 70, { ls: '4px' });
    title(ctx, t, T('invisible') - 0.1, sc.T.end + 0.3, 'AN INVISIBLE COAT', W / 2, 380, 84, { col: '#7fe3ff', ls: '2px', maxW: 1000 });
    title(ctx, t, T('germs') - 0.1, sc.T.end + 0.3, 'keeps germs out', W / 2, 1180, 60, { col: '#8dff9e' });
  },
};
RLKIT.scenes.wash = {
  sfx(sc, S) { S('whoosh', sc.T.at); S('stamp', T('scrubs')); },
  gl(sc, t, lt) {
    const coat = 1 - E(t, T('scrubs') - 0.2, T('too') + 0.3);
    return { cam: cam([0.6 - 0.4 * lt / 4, 1.4, 3.7], [0, 0.88, 0], 34, 0.04), P: P({ coat, bub: E(t, sc.T.at, sc.T.at + 0.8), warm: 0.3 }, t), V: V([US]) }; },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.3, 'WASHED', W / 2, 270, 90, { ls: '4px' });
    title(ctx, t, T('scrubs') - 0.1, sc.T.end + 0.3, 'coat scrubbed off', W / 2, 380, 62, { col: '#ff8a8a' });
  },
};
RLKIT.scenes.cold = {
  sfx(sc, S) { S('buzz', T('sneak')); S('whooshDown', T('cold') - 0.2); S('ding', T('safe')); },
  gl(sc, t, lt) {
    const inS = E(t, T('sneak') - 0.2, T('sneak') + 0.9), cold = E(t, T('cold') - 0.3, T('cold') + 0.5);
    return { cam: cam([-0.5 + 0.3 * lt / 4, 1.3, 3.5], [0, 0.88, 0], 34, 0.04), P: P({ frost: cold, warm: 0.4 * (1 - cold), gg: 0.6 * (1 - 0.8 * cold) }, t),
      V: V([US], swarm(t * (1 - 0.85 * cold), 0, 0, 0.66 - 0.2 * inS, 8)) }; },
  ui(ctx, sc, t) {
    title(ctx, t, T('sneak') - 0.1, sc.T.end + 0.3, 'GERMS CAN GET IN', W / 2, 270, 76, { col: '#8dff9e', ls: '3px' });
    title(ctx, t, T('cold') - 0.1, sc.T.end + 0.3, '❄ so keep it cold', W / 2, 380, 64, { col: '#9fdcff' });
  },
};
RLKIT.scenes.eu = {
  sfx(sc, S) { S('stamp', T('banned')); S('ding', T('stays on')); },
  gl(sc, t, lt) {
    return { cam: cam([-0.6 + 0.4 * lt / 4, 1.3, 3.6], [0, 0.88, 0], 34, 0.04), P: P({ warm: 1, cup: 0, coat: E(t, T('stays on') - 0.4, T('stays on') + 0.3) }, t), V: V([EU], t > T('stays on') - 0.3 ? swarm(t, 0, 0, 0.66, 6, 1) : []) }; },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.3, 'IN EUROPE', W / 2, 270, 80, { ls: '4px' });
    stamp(ctx, t, T('banned'), sc.T.end + 0.3, 'WASHING BANNED', W / 2, 410, { size: 70 });
    title(ctx, t, T('stays on') - 0.1, sc.T.end + 0.3, 'the coat stays on', W / 2, 1180, 60, { col: '#7fe3ff' });
  },
};
RLKIT.scenes.outro = {
  sfx(sc, S) { S('stamp', T('Two different')); },
  gl(sc, t, lt) { const k = ease.out(clamp(lt / 5));
    return { cam: cam([0, 1.7 + 0.3 * k, 6.2 + 0.5 * k], [0, 0.9, 0], 34, 0.04), P: P({ split: 1, frost: 0.6 }, t), V: V([{ x: -0.56, z: 0 }, { x: 0.56, z: 0, brown: true }]) }; },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, DURATION + 1, 'SAME EGG', W / 2, 270, 100, { ls: '6px' });
    title(ctx, t, T('Two different') - 0.1, DURATION + 1, 'two ways to keep you safe', W / 2, 390, 56, { col: RLKIT.accent });
    const l = project([-0.56, 1.45, 0]), r = project([0.56, 1.45, 0]);
    title(ctx, t, sc.T.at + 0.4, DURATION + 1, 'COLD', l[0], l[1] - 40, 48, { col: '#9fdcff', ls: '3px' });
    title(ctx, t, sc.T.at + 0.5, DURATION + 1, 'COAT', r[0], r[1] - 40, 48, { col: '#7fe3ff', ls: '3px' });
  },
};
