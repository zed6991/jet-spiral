// Real kit: "Why RAM Costs 5x More Now" (shorts/ram-price). A DDR5 stick standing on end, a stacked HBM tower that explodes
// apart, an iridescent silicon wafer with die highlights (1 vs 3), coin stacks and a server aisle.
'use strict';
RLKIT.accent = '#5cc8ff';
RLKIT.spp = 12;
RLKIT.look = { bloom: 0.45, vig: 0.3, grain: 0.016, sat: 1.08 };
RLKIT.glsl = `
#define MAXT 70.0
#define STEPS 200
// uScene 0 stick, 1 tower, 2 wafer, 3 aisle, 4 pay (tower+stick+coins)
// uP: 0 time, 1 yaw, 2 tower gap, 3 highlight regular, 4 highlight tower, 5 coins left, 6 coins right, 7 dim, 8 wafer spin, 9 stick in aisle
const int NLIGHT = 2;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  if (i == 0){ L = normalize(vec3(-0.5, 0.75, 0.6)); col = vec3(2.6, 2.7, 3.0)*(1.0 - 0.75*uP[7])*(uScene == 2 ? 0.35 : 1.0); dist = 40.0; soft = 8.0; }
  else { L = normalize(vec3(0.75, 0.25, 0.4)); col = vec3(0.5, 0.8, 1.5)*(1.0 - 0.5*uP[7]); dist = 40.0; soft = 9.0; }
}
vec3 ambient(vec3 n){ return mix(vec3(0.03, 0.035, 0.05), vec3(0.12, 0.14, 0.18), 0.5 + 0.5*n.y); }
float box2(vec2 q, vec2 b, float s){ vec2 d = abs(q) - b; return 1.0 - smoothstep(-s, s, max(d.x, d.y)); }
float softbox(vec3 d, vec3 c, vec2 size, float s){
  float k = dot(d, c); if (k <= 0.0) return 0.0;
  vec3 r = normalize(cross(abs(c.y) > 0.9 ? vec3(0.0,0.0,1.0) : vec3(0.0,1.0,0.0), c)); vec3 u = cross(c, r);
  return box2(vec2(dot(d, r), dot(d, u))/k, size, s);
}
vec3 env(vec3 d){
  vec3 c = mix(vec3(0.01, 0.014, 0.024), vec3(0.04, 0.06, 0.1), smoothstep(-0.3, 0.9, d.y));
  if (BOUNCE == 1){
    c += vec3(0.16, 0.2, 0.28)*smoothstep(-0.3, 0.8, d.y);
    float sb = uScene == 2 ? 0.1 : 1.0;
    c += sb*vec3(8.0, 8.5, 9.5)*softbox(d, normalize(vec3(-0.5, 0.75, 0.6)), vec2(0.8, 0.5), 0.08);
    c += sb*vec3(2.0, 3.5, 6.0)*softbox(d, normalize(vec3(0.9, 0.2, 0.4)), vec2(0.25, 0.9), 0.06);
    c += sb*vec3(5.0, 3.0, 1.6)*softbox(d, normalize(vec3(-0.9, -0.05, 0.3)), vec2(0.15, 0.5), 0.05);
  }
  return c;
}
// DDR5 stick standing on end: local x width, y height, z thin
float stickD(vec3 q, out float part){
  part = 1.0;
  float d = sdBox(q, vec3(0.5, 1.75, 0.018)) - 0.01;
  d = max(d, -sdBox(q - vec3(0.12, -1.8, 0.0), vec3(0.018, 0.1, 0.1)));
  vec3 c = q; c.x = abs(c.x) - 0.235; c.z = abs(c.z) - 0.03;
  c.y -= clamp(floor((c.y + 1.2)/0.43 + 0.5), 0.0, 6.0)*0.43 - 1.2;
  float ch = sdBox(c, vec3(0.17, 0.17, 0.02)) - 0.006;
  if (ch < d){ d = ch; part = 2.0; }
  return d;
}
vec3 stickLocal(vec3 p, vec3 o, float yaw){ vec3 q = p - o; q.xz = rot(yaw)*q.xz; return q; }
float towerD(vec3 q, out float part){
  part = 3.0;
  float d = sdBox(q - vec3(0.0, 0.05, 0.0), vec3(1.05, 0.05, 1.05)) - 0.01;       // base die
  for (int i = 0; i < 8; i++){
    float y = 0.2 + float(i)*(0.14 + uP[2]);
    float k = sdBox(q - vec3(0.0, y, 0.0), vec3(0.88, 0.05, 0.88)) - 0.012;
    if (k < d){ d = k; part = 3.0; }
    if (uP[2] < 0.5){ float b = sdBox(q - vec3(0.0, y - 0.07 - uP[2]*0.5, 0.0), vec3(0.8, 0.02 + uP[2]*0.0, 0.8)); if (b < d){ d = b; part = 4.0; } }
  }
  return d;
}
float wafer(vec3 p){ return sdCyl(p, 1.9, 0.016) - 0.006; }
float aisle(vec3 p, out float part){
  part = 5.0; vec3 q = p; q.x = abs(q.x) - 1.9; float zc = floor(q.z/1.25 + 0.5); q.z -= zc*1.25;
  float d = sdBox(q - vec3(0.0, 2.2, 0.0), vec3(0.62, 2.2, 0.6)) - 0.01;
  d = min(d, 7.5 - p.y);
  return d;
}
float coins(vec3 p, vec3 o, float n){
  if (n <= 0.0) return 1e5;
  vec3 q = p - o; float i = clamp(floor(q.y/0.13), 0.0, n - 1.0);
  q.y -= (i + 0.5)*0.13; q.xz += 0.018*vec2(sin(i*2.7), cos(i*4.1));
  return sdRCyl(q, 0.42, 0.058, 0.012);
}
vec2 map(vec3 p){
  vec2 r = vec2(p.y, 1.0);
  float pt;
  if (uScene == 0){ vec3 q = stickLocal(p, vec3(0.0, 1.85, 0.0), uP[1]); float d = stickD(q, pt); r = opU(r, vec2(d, 2.0 + pt)); }
  else if (uScene == 1){ vec3 q = p; q.xz = rot(uP[1])*q.xz; float d = towerD(q, pt); r = opU(r, vec2(d, 2.0 + pt)); }
  else if (uScene == 2){ vec3 q = p - vec3(0.0, 2.2, 0.0); q.yz = rot(1.35)*q.yz; q.xz = rot(uP[8])*q.xz; r = opU(r, vec2(wafer(q), 8.0)); }
  else if (uScene == 3){ float d = aisle(p, pt); r = opU(r, vec2(d, 7.0));
    if (uP[9] > 0.0){ vec3 q = stickLocal(p, vec3(0.0, 0.62, 3.2), uP[1]); q /= 0.34; float s = stickD(q, pt)*0.34; r = opU(r, vec2(s, 2.0 + pt)); } }
  else {
    vec3 q = (p - vec3(-1.05, 0.0, 0.0)); q.xz = rot(0.5)*q.xz; float d = towerD(q/0.62, pt)*0.62; r = opU(r, vec2(d, 2.0 + pt));
    vec3 s = stickLocal(p, vec3(1.05, 1.15, 0.0), -0.4)/0.62; d = stickD(s, pt)*0.62; r = opU(r, vec2(d, 2.0 + pt));
    float c = min(coins(p, vec3(-1.05, 0.86, 0.0), uP[5]), coins(p, vec3(1.05, 2.3, 0.0), uP[6]));
    r = opU(r, vec2(c, 9.0));
  }
  return r;
}
vec3 irid(float x){ return 0.55 + 0.45*cos(TAU*(x + vec3(0.0, 0.33, 0.67))); }
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (id < 1.5){ m.alb = vec3(0.03, 0.035, 0.045); m.rough = 0.14; m.spec = 1.0; }
  else if (id < 3.5){      // PCB + gold fingers
    vec3 q = uScene == 3 ? stickLocal(p, vec3(0.0, 0.62, 3.2), uP[1])/0.34 : uScene == 4 ? stickLocal(p, vec3(1.05, 1.15, 0.0), -0.4)/0.62 : stickLocal(p, vec3(0.0, 1.85, 0.0), uP[1]);
    m.alb = vec3(0.02, 0.13, 0.1); m.rough = 0.28;
    float xw = floor(q.x*22.0), tr = smoothstep(0.06, 0.02, abs(fract(q.x*22.0) - 0.5))*step(0.45, h2(ivec2(int(xw), int(floor(q.y*2.2)))));
    m.alb += vec3(0.1, 0.3, 0.22)*tr;
    if (uScene == 3) m.emit = m.alb*1.2 + vec3(0.01, 0.02, 0.03);
    if (q.y < -1.5){ float s = step(0.42, fract(q.x*26.0)); m.alb = mix(vec3(0.02, 0.09, 0.075), vec3(1.0, 0.76, 0.34), s); m.metal = s; m.rough = 0.22; }
  }
  else if (id < 4.5){ m.alb = vec3(0.055); m.rough = 0.3; m.spec = 0.9; if (uScene == 3) m.emit = vec3(0.07, 0.09, 0.12); }
  else if (id < 5.5){ vec2 u = fract(p.xz*5.0); float ln = smoothstep(0.06, 0.03, min(min(u.x, 1.0 - u.x), min(u.y, 1.0 - u.y)));
    m.alb = mix(vec3(0.6, 0.62, 0.68), irid(0.15*(p.x + p.z) + 0.6*dot(n, -rd)), 0.55)*(1.0 - 0.7*ln*step(0.5, n.y)); m.metal = 1.0; m.rough = 0.22; }
  else if (id < 6.5){ m.alb = vec3(1.0, 0.75, 0.32); m.metal = 1.0; m.rough = 0.28; }
  else if (id < 7.5){      // server racks
    m.alb = vec3(0.025, 0.028, 0.034); m.rough = 0.32;
    float zr = abs(fract(p.z/1.25 + 0.5) - 0.5)*1.25;
    if (abs(n.x) > 0.7 && p.y < 7.3 && zr < 0.54){
      vec2 u = vec2(p.z, p.y);
      vec2 c = vec2(u.x*14.0, u.y*6.0); vec2 f = fract(c); ivec2 i = ivec2(floor(c));
      float on = step(0.45, h2(i)), blink = step(0.25, fract(uP[0]*(0.4 + 1.5*h2(i + 7)) + h2(i + 3)));
      float led = smoothstep(0.32, 0.12, length((f - 0.5)*vec2(1.0, 2.2)));
      vec3 col = h2(i + 11) > 0.82 ? vec3(1.0, 0.5, 0.15) : vec3(0.15, 0.7, 1.0);
      m.emit = col*led*on*blink*3.0*smoothstep(26.0, 10.0, length(p - vec3(0.0, 2.0, 8.0)));
    }
    if (p.y > 7.3){ float s = smoothstep(0.34, 0.26, abs(p.x)); m.emit = vec3(0.6, 0.8, 1.0)*s*0.3; }
  }
  else if (id < 8.5){      // wafer
    vec3 q = p - vec3(0.0, 2.2, 0.0); q.yz = rot(1.35)*q.yz; q.xz = rot(uP[8])*q.xz;
    vec2 u = q.xz/0.3; ivec2 c = ivec2(floor(u)); vec2 f = fract(u);
    float line = smoothstep(0.05, 0.02, min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)));
    vec3 ir = irid(0.7*dot(n, -rd) + 0.2*length(q.xz) + 0.05*float(c.x - c.y));
    m.alb = mix(vec3(0.72, 0.74, 0.8), ir*ir, 0.82)*(1.0 - 0.6*line); m.metal = 1.0; m.rough = 0.2;
    if (length(q.xz) > 1.82) { m.alb = vec3(0.6); m.rough = 0.3; }
    vec3 glow = vec3(0.0);
    if (c == ivec2(-3, 0)) glow = vec3(0.2, 0.75, 1.0)*uP[3];
    if (c.y == 0 && (c.x == 1 || c.x == 2 || c.x == 3)) glow = vec3(1.0, 0.6, 0.15)*uP[4];
    if (c.y == 0 && c.x == 0) glow = vec3(0.0);
    m.emit = glow*(1.0 - 0.5*line)*1.5;
  }
  else { m.alb = vec3(1.0, 0.74, 0.3); m.metal = 1.0; m.rough = 0.3; }
  return m;
}
`;
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const RED = '#ff5d6c', BLUE = RLKIT.accent, AMB = '#ffb347';
function cam(pos, tgt, fov = 34, aper = 0.01) { return { pos, tgt, fov, aper, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const P = (o = {}, t = 0) => [t, o.yaw ?? 0, o.gap ?? 0, o.hi ?? 0, o.hiT ?? 0, o.cL ?? 0, o.cR ?? 0, o.dim ?? 0, o.spin ?? 0, o.stick ?? 0];
function bigNum(ctx, t, t0, t1, s, x, y, size, col) { const k = 1 + 0.5 * (1 - ease.out(clamp(inv(t0, t0 + 0.25, t)))); ctx.save(); ctx.translate(x, y); ctx.scale(k, k); title(ctx, t, t0, t1, s, 0, 0, size, { col, d: 0.2 }); ctx.restore(); }

RLKIT.under = (ctx) => { const g = ctx.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, 'rgba(4,6,14,0.82)'); g.addColorStop(0.72, 'rgba(4,6,14,0.55)'); g.addColorStop(1, 'rgba(4,6,14,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 560);
  const b = ctx.createLinearGradient(0, 1380, 0, 1680); b.addColorStop(0, 'rgba(4,6,14,0)'); b.addColorStop(0.5, 'rgba(4,6,14,0.6)'); b.addColorStop(1, 'rgba(4,6,14,0)'); ctx.fillStyle = b; ctx.fillRect(0, 1380, W, 300); };
RLKIT.scenes.hook = {
  sfx(sc, S) { S('blip', T('hundred')); S('riser', T('Now') - 0.5); S('stamp', T('four hundred')); },
  gl(sc, t, lt) { return { id: 0, cam: cam([0.5, 2.3, 9.8 - 0.2 * lt], [0, 2.4, 0], 34), P: P({ yaw: -0.5 + 0.09 * lt }, t) }; },
  ui(ctx, sc, t) {
    callout(ctx, t, 0.15, sc.T.end + 0.3, '32 GB DDR5 kit', W / 2, 180, null, null, { size: 42 });
    bigNum(ctx, t, T('A year') + 0.2, T('Now') - 0.05, 'UNDER $100', W / 2, 310, 116, '#fff');
    bigNum(ctx, t, T('Now'), sc.T.end + 0.3, '$450', W / 2, 330, 200, RED);
  },
};
RLKIT.scenes.ai = {
  sfx(sc, S) { S('ding', T('happened')); S('stamp', T('AI')); },
  gl(sc, t, lt) { return { id: 3, cam: cam([0, 1.8, 11 - 1.1 * lt], [0, 2.3, -4], 42), P: P({}, t) }; },
  ui(ctx, sc, t) { title(ctx, t, sc.T.at + 0.1, T('AI') - 0.05, 'WHAT HAPPENED?', W / 2, 300, 84, { ls: '3px' });
    bigNum(ctx, t, T('AI'), sc.T.end + 0.3, 'AI', W / 2, 340, 260, BLUE); },
};
RLKIT.scenes.tower = {
  sfx(sc, S) { S('blip', T('special')); S('riser', T('stacked') - 0.2); S('ding', T('tiny tower')); },
  gl(sc, t, lt) { const g = 0.22 * E(t, T('stacked') - 0.1, T('tiny tower') + 0.3);
    return { id: 1, cam: cam([4.0, 3.6, 6.6], [0, 1.75 + g * 2.0, 0], 36), P: P({ yaw: 0.25 + 0.06 * lt, gap: g }, t) }; },
  ui(ctx, sc, t) { title(ctx, t, T('special') - 0.1, sc.T.end + 0.3, 'SPECIAL AI MEMORY', W / 2, 270, 74, { ls: '3px', maxW: 1000 });
    title(ctx, t, T('stacked') - 0.1, sc.T.end + 0.3, 'STACKED LIKE A TOWER', W / 2, 380, 66, { col: BLUE, ls: '2px', maxW: 1000 }); },
};
RLKIT.scenes.wafer = {
  sfx(sc, S) { S('whoosh', T('same') - 0.1); S('ding', T('silicon')); S('blip', T('your computer')); },
  gl(sc, t, lt) { return { id: 2, cam: cam([0.5, 3.0, 13.0], [0, 2.75, 0], 34), P: P({ spin: 0.35 * lt }, t) }; },
  ui(ctx, sc, t) { title(ctx, t, T('same') - 0.1, sc.T.end + 0.3, 'SAME SILICON DISC', W / 2, 270, 80, { ls: '3px', maxW: 1000 });
    title(ctx, t, T('your computer') - 0.2, sc.T.end + 0.3, 'AS YOUR RAM', W / 2, 385, 84, { col: BLUE, ls: '3px' }); },
};
RLKIT.scenes.catch = {
  sfx(sc, S) { S('stamp', T('catch')); S('blip', T('tower uses')); for (let i = 0; i < 3; i++) S('ding', T('three') + i * 0.14, { gain: -8 }); },
  gl(sc, t, lt) { const k = ease.out(clamp(lt / 3));
    return { id: 2, cam: cam([0.1, 2.5, 11.0 - 1.4 * k], [0.05, 2.5, 0], 30), P: P({ hi: E(t, T('tower uses') - 0.2, T('tower uses') + 0.2), hiT: E(t, T('three') - 0.2, T('three') + 0.4) }, t) }; },
  ui(ctx, sc, t) { title(ctx, t, sc.T.at + 0.1, T('three') - 0.1, 'THE CATCH', W / 2, 300, 100, { ls: '4px' });
    title(ctx, t, T('three') - 0.1, sc.T.end + 0.3, '≈3× MORE DISC', W / 2, 300, 104, { col: AMB, ls: '2px', maxW: 1000 });
    title(ctx, t, T('three') + 0.1, sc.T.end + 0.3, 'for every gigabyte', W / 2, 410, 52, { weight: 600 }); },
};
RLKIT.scenes.pay = {
  sfx(sc, S) { for (let i = 0; i < 12; i++) S('blip', T('far more') + i * 0.09, { gain: -18 }); S('stamp', T('followed')); },
  gl(sc, t, lt) { const c = E(t, T('far more') - 0.2, T('followed') + 0.1);
    return { id: 4, cam: cam([0.2, 2.6, 11.0], [0, 2.1, 0], 34), P: P({ cL: Math.ceil(26 * c), cR: Math.ceil(3 * c), yaw: 0 }, t) }; },
  ui(ctx, sc, t) { const a = project([-1.05, 0, 0.8]), b = project([1.05, 0, 0.8]);
    title(ctx, t, sc.T.at + 0.2, sc.T.end + 0.3, 'AI TOWER', a[0], 1660, 46, { col: AMB });
    title(ctx, t, sc.T.at + 0.2, sc.T.end + 0.3, 'YOUR RAM', b[0], 1660, 46, { col: BLUE });
    title(ctx, t, T('followed') - 0.1, sc.T.end + 0.3, 'FOLLOWED THE MONEY', W / 2, 270, 74, { ls: '3px', maxW: 1000 }); },
};
RLKIT.scenes.quit = {
  sfx(sc, S) { S('whooshDown', sc.T.at + 0.2); S('stamp', T('quit')); S('buzz', T('regular')); },
  gl(sc, t, lt) { return { id: 0, cam: cam([-0.8, 2.2, 9.8], [0, 2.4, 0], 34), P: P({ yaw: 0.45, dim: E(t, T('quit') - 0.1, T('quit') + 0.5) }, t) }; },
  ui(ctx, sc, t) { stamp(ctx, t, T('quit'), sc.T.end + 0.3, 'QUIT', W / 2, 310, { size: 140, col: RED, sub: 'Micron · Crucial · Dec 2025' }); },
};
RLKIT.scenes.years = {
  sfx(sc, S) { S('blip', T('factories take')); S('ding', T('years')); },
  gl(sc, t, lt) { return { id: 3, cam: cam([0.2, 4.6, 9 - 0.3 * lt], [0, 1.3, -5], 42), P: P({}, t) }; },
  ui(ctx, sc, t) { title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.3, 'NEW FACTORIES', W / 2, 270, 92, { ls: '3px' });
    title(ctx, t, T('years') - 0.1, sc.T.end + 0.3, 'TAKE YEARS', W / 2, 390, 104, { col: BLUE, ls: '3px' }); },
};
RLKIT.scenes.outro = {
  sfx(sc, S) { S('ding', T('waits')); S('stamp', T('chatbot')); },
  gl(sc, t, lt) { const k = ease.out(clamp(lt / 5)); return { id: 3, cam: cam([0.7 - 0.3 * k, 0.7 + 0.4 * k, 6.1 + 1.6 * k], [0, 1.15, 0], 38, 0.01), P: P({ stick: 1, yaw: -0.5 + 0.05 * lt }, t) }; },
  ui(ctx, sc, t) { title(ctx, t, T('waits') - 0.1, DURATION + 1, 'YOUR COMPUTER WAITS', W / 2, 270, 74, { ls: '2px', maxW: 1000 });
    stamp(ctx, t, T('chatbot'), DURATION + 1, 'BEHIND A CHATBOT', W / 2, 410, { size: 74, col: BLUE, rot: -0.04 }); },
};
