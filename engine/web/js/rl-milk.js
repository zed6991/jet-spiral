// Real kit: "Why Milk Is Always at the Back of the Store" (shorts/milk-back). A tilt-shift miniature supermarket on a
// studio table: aisles stocked with product boxes, a glass-door milk fridge wall across the back, a backroom with
// condenser units and pipes, a loading dock and a delivery truck. Overlays draw the shopper's walk.
// World: entrance at z = +8 (front), back wall z = -8, backroom to z = -9.6, dock beyond.
'use strict';
RLKIT.accent = '#7fd3ff';
RLKIT.spp = 12;
RLKIT.expo = 1.0;
RLKIT.look = { bloom: 0.42, vig: 0.3, grain: 0.018, sat: 1.08 };

RLKIT.glsl = `
#define MAXT 90.0
#define STEPS 220
// uP: 0 truck z offset (0 = docked), 1 fridge glow, 2 shelf highlight (snack glow), 3 machine highlight, 4 time, 5 truck on
const int NLIGHT = 2;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  if (i == 0){ L = normalize(vec3(-0.35, 0.9, 0.3)); col = vec3(2.6, 2.45, 2.25); dist = 60.0; soft = 10.0; }
  else { L = normalize(vec3(0.6, 0.5, -0.6)); col = vec3(0.7, 0.8, 1.0); dist = 60.0; soft = 8.0; }
}
vec3 ambient(vec3 n){ return mix(vec3(0.05,0.05,0.055), vec3(0.16,0.16,0.17), 0.5 + 0.5*n.y); }
vec3 env(vec3 d){
  vec3 c = mix(vec3(0.03,0.03,0.035), vec3(0.09,0.09,0.1), smoothstep(-0.3, 0.8, d.y));
  if (BOUNCE == 1) c += vec3(2.5)*smoothstep(0.8, 0.95, d.y);
  return c;
}
float sdEll(vec3 p, vec3 r){ float k0 = length(p/r), k1 = length(p/(r*r)); return k0*(k0 - 1.0)/k1; }
float sdCap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba)/dot(ba, ba), 0.0, 1.0); return length(pa - ba*h) - r; }
// ---- aisles: 5 shelving units along z
float shelves(vec3 p, out float pid){
  pid = 0.0;
  float ax = clamp(floor(p.x/2.0 + 0.5), -2.0, 2.0);
  vec3 q = p - vec3(ax*2.0, 0.0, -0.6);
  float unit = sdBox(q - vec3(0.0, 0.62, 0.0), vec3(0.34, 0.62, 4.2));
  if (unit > 0.3) return unit;
  float lv = mod(q.y - 0.12, 0.3);
  float slot = sdBox(vec3(q.x, lv - 0.17, q.z), vec3(0.5, 0.11, 4.1));
  slot = max(slot, 0.06 - abs(q.x));
  slot = max(slot, q.y - 1.18);
  float d = max(unit, -slot);
  // products in the slots
  float cz = floor(q.z/0.22 + 0.5);
  float cy = floor((q.y - 0.12)/0.3);
  float sx = sign(q.x);
  float hs = h3(ivec3(int(ax*2.0 + sx), int(cy), int(cz)));
  float hh = 0.075 + 0.03*hs;
  vec3 pq = vec3(abs(q.x) - 0.2, lv - 0.06 - hh, q.z - cz*0.22);
  float prod = sdBox(pq, vec3(0.1, hh, 0.085)) - 0.008;
  prod = max(prod, abs(q.z) - 4.1);
  prod = max(prod, q.y - 1.18);
  prod = max(prod, -q.y + 0.12);
  if (prod < d){ pid = 1.0 + hs; return prod; }
  return d;
}
// ---- fridge wall across the back, glass doors, milk jugs inside
float jugs(vec3 p){
  vec3 q = p - vec3(0.0, 0.0, -7.75);
  if (abs(q.x) > 5.9 || q.y > 1.95 || q.y < 0.15) return 0.3;
  float cx = floor(q.x/0.26 + 0.5);
  float lv = mod(q.y - 0.18, 0.44);
  vec3 j = vec3(q.x - cx*0.26, lv - 0.17, q.z);
  float body = sdBox(j, vec3(0.085, 0.13, 0.085)) - 0.02;
  float neck = sdCyl(j - vec3(0.0, 0.17, 0.0), 0.04, 0.04);
  return min(body, neck);
}
float fridgeWall(vec3 p){
  float wall = sdBox(p - vec3(0.0, 1.1, -7.75), vec3(6.0, 1.1, 0.45));
  float rec = sdBox(p - vec3(0.0, 1.05, -7.55), vec3(5.92, 0.9, 0.4));
  float d = max(wall, -rec);
  // door mullions every 1.2
  float mx = abs(mod(p.x + 0.6, 1.2) - 0.6);
  float mul = max(sdBox(p - vec3(0.0, 1.05, -7.33), vec3(5.95, 0.92, 0.03)), mx - 0.025);
  d = min(d, mul);
  // shelf rails inside
  float rail = sdBox(vec3(p.x, mod(p.y - 0.18, 0.44) - 0.0, p.z + 7.75), vec3(5.92, 0.012, 0.3));
  rail = max(rail, abs(p.y - 1.05) - 0.9);
  return min(d, rail);
}
float glassD(vec3 p){ return sdBox(p - vec3(0.0, 1.05, -7.3), vec3(5.92, 0.9, 0.006)); }
// ---- store shell: floor plate, low cutaway walls, backroom
float shell(vec3 p){
  float base = sdBox(p - vec3(0.0, -0.15, -1.5), vec3(6.5, 0.15, 11.0));
  float walls = 1e5;
  walls = min(walls, sdBox(p - vec3(-6.3, 0.35, -0.8), vec3(0.15, 0.35, 8.8)));
  walls = min(walls, sdBox(p - vec3(6.3, 0.35, -0.8), vec3(0.15, 0.35, 8.8)));
  float front = sdBox(p - vec3(0.0, 0.35, 7.9), vec3(6.45, 0.35, 0.12));
  front = max(front, -sdBox(p - vec3(0.0, 0.35, 7.9), vec3(1.2, 0.5, 0.3)));
  walls = min(walls, front);
  // backroom rear wall with a dock opening
  float rear = sdBox(p - vec3(0.0, 0.35, -9.6), vec3(6.45, 0.35, 0.12));
  rear = max(rear, -sdBox(p - vec3(2.0, 0.9, -9.6), vec3(0.85, 1.0, 0.3)));
  walls = min(walls, rear);
  // checkout counters near the entrance
  float co = sdBox(vec3(abs(p.x) - 3.0, p.y - 0.28, p.z - 6.2), vec3(0.8, 0.28, 0.3)) - 0.02;
  return min(min(base, walls), co);
}
float machines(vec3 p, out float isFan){
  isFan = 0.0;
  vec3 q = p - vec3(-3.2, 0.0, -8.75);
  float cx = clamp(floor(q.x/1.3 + 0.5), -1.0, 1.0);
  vec3 u = q - vec3(cx*1.3, 0.42, 0.0);
  float box = sdBox(u, vec3(0.5, 0.42, 0.35)) - 0.03;
  float fan = sdCyl(u - vec3(0.0, 0.43, 0.0), 0.33, 0.03);
  float d = min(box, fan);
  if (fan < box + 0.001) isFan = 1.0;
  // pipes from each unit up and into the top of the fridge wall
  float pipe = 1e5;
  for (int i = 0; i < 3; i++){
    float x = -3.2 + float(i - 1)*1.3 + 0.35;
    pipe = min(pipe, sdCap(p, vec3(x, 0.84, -8.75), vec3(x, 2.35, -8.75), 0.05));
    pipe = min(pipe, sdCap(p, vec3(x, 2.35, -8.75), vec3(x, 2.35, -7.75), 0.05));
    pipe = min(pipe, sdCap(p, vec3(x, 2.35, -7.75), vec3(x + 4.0 + float(i)*0.6, 2.35, -7.75), 0.045));
  }
  return min(d, pipe);
}
float truck(vec3 p){
  if (uP[5] <= 0.0) return 1e5;
  vec3 q = (p - vec3(2.0, 0.0, -11.4 - uP[0]))/0.72;
  if (length(q - vec3(0.0, 1.0, -0.8)) > 4.0) return (length(q - vec3(0.0, 1.0, -0.8)) - 3.6)*0.72;
  float box = sdBox(q - vec3(0.0, 1.15, 0.0), vec3(0.78, 0.8, 2.2)) - 0.03;
  float cab = sdBox(q - vec3(0.0, 0.85, -2.85), vec3(0.74, 0.55, 0.55)) - 0.08;
  cab = smin(cab, sdBox(q - vec3(0.0, 0.5, -3.15), vec3(0.74, 0.2, 0.4)) - 0.05, 0.1);
  vec3 w = q; w.x = abs(w.x) - 0.62; w.z = (w.z < -1.5 ? w.z + 2.85 : w.z + 1.2);
  float wh = sdCyl(w.yxz - vec3(0.28, 0.0, 0.0), 0.28, 0.12);
  return min(min(box, cab), wh)*0.72;
}
vec2 map(vec3 p){
  vec2 r = vec2(p.y + 0.3, 9.0);   // studio table
  r = opU(r, vec2(shell(p), 1.0));
  float pid; float s = shelves(p, pid); r = opU(r, vec2(s, pid > 0.0 ? 10.0 + pid : 2.0));
  r = opU(r, vec2(fridgeWall(p), 3.0));
  r = opU(r, vec2(jugs(p), 4.0));
  r = opU(r, vec2(glassD(p), 5.0));
  float isFan; float mch = machines(p, isFan); r = opU(r, vec2(mch, isFan > 0.5 ? 7.0 : 6.0));
  r = opU(r, vec2(truck(p), 8.0));
  return r;
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (id < 1.5){
    // floor tiles / walls
    if (p.y < 0.01 && n.y > 0.9){
      vec2 tq = floor(p.xz/0.5); float ck = mod(tq.x + tq.y, 2.0);
      m.alb = mix(vec3(0.86, 0.82, 0.74), vec3(0.74, 0.69, 0.6), ck); m.rough = 0.2; m.spec = 0.8;
      if (p.z < -8.0) m.alb = vec3(0.5, 0.55, 0.6);
    } else { m.alb = vec3(0.92, 0.9, 0.86); m.rough = 0.6; if (p.y > 0.45 && p.y < 0.62) m.alb = vec3(0.1, 0.55, 0.32); }
  } else if (id < 2.5){ m.alb = vec3(0.93, 0.93, 0.94); m.rough = 0.35; if (p.y > 1.2 && p.y < 1.235) m.alb = vec3(0.85, 0.2, 0.18); }
  else if (id < 3.5){ m.alb = vec3(0.9, 0.91, 0.93); m.rough = 0.3;
    if (p.z < -7.9 && abs(p.y - 1.05) < 0.9) m.emit = vec3(0.75, 0.88, 1.0)*1.6*uP[1]; }
  else if (id < 4.5){ m.alb = vec3(0.95); m.rough = 0.25; m.sss = 0.7; m.sssCol = vec3(0.9, 0.95, 1.0);
    float cap = step(0.13, mod(p.y - 0.18, 0.44) - 0.17);
    m.alb = mix(m.alb, vec3(0.15, 0.35, 0.95), cap);
    m.emit = vec3(0.5, 0.6, 0.7)*0.25*uP[1]; }
  else if (id < 5.5){ m.film = 6000.0; m.alb = vec3(0.92, 0.96, 1.0); m.spec = 0.8; }
  else if (id < 6.5){ m.alb = vec3(0.7, 0.72, 0.75); m.metal = 0.6; m.rough = 0.3;
    m.emit = vec3(0.3, 0.7, 1.0)*0.6*uP[3]*(0.6 + 0.4*sin(uTime*6.0 + p.x*3.0)); }
  else if (id < 7.5){
    vec3 q = p - vec3(-3.2, 0.0, -8.75); float cx = clamp(floor(q.x/1.3 + 0.5), -1.0, 1.0);
    vec2 f = q.xz - vec2(cx*1.3, 0.0); float a = atan(f.y, f.x) + uP[4]*9.0;
    float blade = step(0.5, fract(a*4.0/TAU)); float rr = length(f);
    m.alb = mix(vec3(0.05), vec3(0.4), blade*step(rr, 0.3)*step(0.06, rr)); m.rough = 0.5;
    m.emit = vec3(0.3, 0.7, 1.0)*0.4*uP[3]; }
  else if (id < 8.5){
    vec3 q = (p - vec3(2.0, 0.0, -11.4 - uP[0]))/0.72;
    m.alb = q.z < -2.2 ? vec3(0.12, 0.35, 0.75) : vec3(0.95, 0.95, 0.96); m.rough = 0.35;
    if (q.z > -2.2 && abs(q.y - 1.15) < 0.16) m.alb = vec3(0.12, 0.35, 0.75);
    if (q.y < 0.56 && abs(q.x) > 0.5) { m.alb = vec3(0.03); m.rough = 0.8; }
  } else if (id < 9.5){
    vec3 wp = p*vec3(0.25, 1.0, 1.6);
    float g = fbm3(vec3(wp.x*0.6, 0.0, wp.z) + vec3(0.0, 0.0, fbm3(p*0.2, 2)*3.0), 4);
    m.alb = mix(vec3(0.05,0.028,0.015), vec3(0.16,0.09,0.045), 0.5 + 0.5*sin(g*24.0)); m.rough = 0.3;
  } else {
    float hs = id - 11.0;
    vec3 c = 0.5 + 0.5*cos(TAU*(hs*0.9 + vec3(0.0, 0.33, 0.67)));
    c = mix(c, vec3(0.95, 0.9, 0.8), step(0.8, fract(hs*7.0))*0.6);
    m.alb = c*0.95; m.rough = 0.4;
    // snack glow when the walk passes
    m.emit = c*0.9*uP[2]*step(fract(hs*13.0), 0.45);
  }
  return m;
}
`;

const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
function cam(pos, tgt, fov = 34, aper = 0.25) { return { pos, tgt, fov, aper, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const P = (o = {}, t = 0) => [o.truckZ ?? 0, o.glow ?? 1, o.snack ?? 0, o.mach ?? 0, t, o.truck ?? 1];
// the shopper's walk: entrance -> up aisle 1 -> across the back -> milk
const WALK = [[0, 0.05, 8.6], [0, 0.05, 5.4], [-1.0, 0.05, 5.0], [-1.0, 0.05, -5.0], [1.0, 0.05, -5.4], [1.0, 0.05, -6.6], [2.6, 0.05, -6.8]];
function walkLine(ctx, t, t0, t1, k, col = RLKIT.accent) {
  const a = fade(t, t0, t1); if (a <= 0) return;
  const pts = WALK.map((q) => { const s = project(q); return [s[0], s[1]]; });
  glowLine(ctx, pts, k, 7, col, { head: true, alpha: a });
}

// ---------------------------------------------------------------- scenes
RLKIT.scenes.hook = {
  sfx(sc, S) { S('blip', T('milk')); S('ding', T('forty')); S('stamp', T('snacks')); },
  gl(sc, t, lt) { const a = -0.25 + 0.04 * lt;
    return { cam: cam([Math.sin(a) * 17, 10, Math.cos(a) * 17 + 3], [0, 0, -2], 36, 0.14), P: P({}, t) }; },
  ui(ctx, sc, t) {
    title(ctx, t, T('milk') - 0.15, sc.T.end + 0.3, 'JUST MILK…', W / 2, 270, 90, { ls: '4px' });
    const a = fade(t, T('forty') - 0.2, sc.T.end + 0.3);
    if (a > 0) { ctx.save(); ctx.globalAlpha *= a; ctx.translate(W / 2, 520); ctx.rotate(-0.04);
      card(ctx, 0, 0, 520, 230, 1, { fill: 'rgba(250,248,240,0.96)', stroke: 'rgba(0,0,0,0.2)', r: 8 }); ctx.shadowBlur = 0;
      font(ctx, 30, 600); ctx.fillStyle = '#555'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('RECEIPT  ·  TOTAL', 0, -60);
      font(ctx, 110, 800); ctx.fillStyle = '#c62828'; ctx.fillText('$' + (40 * ease.out(clamp(inv(T('forty') - 0.2, T('snacks') + 0.3, t)))).toFixed(2), 0, 30); ctx.restore(); }
  },
};
RLKIT.scenes.myth = {
  sfx(sc, S) { S('stamp', T('trap')); S('buzz', T('half true')); },
  gl(sc, t, lt) {
    return { cam: cam([-5 + 0.6 * lt, 7.5, 9], [0, 0.4, -3], 36, 0.12), P: P({}, t) }; },
  ui(ctx, sc, t) {
    stamp(ctx, t, T('trap') - 0.05, T('half true') - 0.1, 'A TRAP?', W / 2, 330, { size: 110, col: '#ff6b6b' });
    stamp(ctx, t, T('half true') - 0.05, sc.T.end + 0.3, 'ONLY HALF TRUE', W / 2, 330, { size: 86, col: RLKIT.accent, rot: 0.04 });
  },
};
RLKIT.scenes.cold = {
  sfx(sc, S) { S('stamp', T('heavy')); S('ding', T('cold')); },
  gl(sc, t, lt) {
    return { cam: cam([1.2 - 0.5 * lt / 4, 2.2, -2.2], [0.4, 0.95, -7.5], 36, 0.12), P: P({ glow: 1.3 }, t) }; },
  ui(ctx, sc, t) {
    title(ctx, t, T('heavy') - 0.1, sc.T.end + 0.3, 'MILK IS HEAVY', W / 2, 280, 84, { ls: '4px' });
    title(ctx, t, T('cold') - 0.1, sc.T.end + 0.3, '❄ and must stay cold', W / 2, 390, 58, { col: RLKIT.accent });
  },
};
RLKIT.scenes.truck = {
  sfx(sc, S) { S('whoosh', sc.T.at); S('ding', T('giant fridges')); S('stamp', T('shortest')); },
  gl(sc, t, lt) {
    const tz = 7 * (1 - E(t, sc.T.at, sc.T.at + 2.2));
    return { cam: cam([17, 11 + 0.4 * lt / 5, -15], [1.2, 0.6, -10.8], 36, 0.1), P: P({ truckZ: tz, glow: 1.3 }, t) }; },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, T('shortest') - 0.1, 'DELIVERED AT THE BACK', W / 2, 270, 64, { ls: '3px', maxW: 1000 });
    const k = ease.inOut(clamp(inv(T('giant fridges') - 0.4, T('giant fridges') + 0.8, t)));
    const pts = [[2.0, 1.0, -10.6], [2.0, 1.0, -9.2], [1.2, 1.0, -8.2], [0.4, 1.0, -7.8]].map((q) => project(q).slice(0, 2));
    glowLine(ctx, pts, k, 8, RLKIT.accent, { head: true, alpha: fade(t, T('giant fridges') - 0.4, sc.T.end + 0.3) });
    title(ctx, t, T('shortest') - 0.1, sc.T.end + 0.3, 'SHORTEST, COLDEST TRIP', W / 2, 270, 64, { col: RLKIT.accent, ls: '3px', maxW: 1000 });
  },
};
RLKIT.scenes.machines = {
  sfx(sc, S) { S('buzz', T('machines')); S('blip', T('pipes')); },
  gl(sc, t, lt) {
    return { cam: cam([-8.0 + 0.6 * lt / 5, 6.5, -15.5], [-2.2, 1.0, -8.4], 34, 0.1), P: P({ mach: E(t, T('machines') - 0.3, T('machines') + 0.4), glow: 1.0, truck: 0 }, t) }; },
  ui(ctx, sc, t) {
    title(ctx, t, T('machines') - 0.1, sc.T.end + 0.3, 'BIG MACHINES', W / 2, 270, 84, { ls: '4px' });
    title(ctx, t, T('pipes') - 0.1, sc.T.end + 0.3, '+ pipes', W / 2, 380, 64, { col: RLKIT.accent });
    title(ctx, t, T('back wall') - 0.1, sc.T.end + 0.3, 'fit best along the back wall', W / 2, 470, 48, { col: '#ddd' });
  },
};
RLKIT.scenes.walk = {
  sfx(sc, S) { S('ding', T('noticed')); S('whoosh', T('walk past') - 0.2); S('riser', T('everything') - 0.6); },
  gl(sc, t, lt) {
    return { cam: cam([0.0, 24, 9.5], [0, 0, -1.0], 34, 0.0), P: P({ snack: E(t, T('walk past'), T('everything') + 0.6) }, t) }; },
  ui(ctx, sc, t) {
    title(ctx, t, T('noticed') - 0.1, T('To reach') - 0.05, 'BUT STORES NOTICED…', W / 2, 260, 66, { ls: '3px' });
    walkLine(ctx, t, T('To reach') - 0.2, sc.T.end + 0.3, clamp(inv(T('To reach') - 0.2, T('everything') + 0.6, t)));
    const p = project(WALK[0]); callout(ctx, t, T('To reach') - 0.2, sc.T.end + 0.3, 'you', p[0] + 160, p[1] - 30, p[0] + 20, p[1] - 10, { size: 40, col: RLKIT.accent });
    const m = project([2.6, 1.0, -7.4]); callout(ctx, t, T('To reach') + 0.2, sc.T.end + 0.3, 'milk', m[0] + 60, m[1] - 120, m[0], m[1], { size: 40 });
    title(ctx, t, T('everything') - 0.1, sc.T.end + 0.3, 'PAST EVERYTHING ELSE', W / 2, 260, 66, { col: '#ffd166', ls: '3px' });
  },
};
RLKIT.scenes.outro = {
  sfx(sc, S) { S('stamp', T('that walk')); },
  gl(sc, t, lt) { const a = 0.35 - 0.05 * lt;
    return { cam: cam([Math.sin(a) * 20, 14, Math.cos(a) * 20 + 2], [0, 0, -2], 34, 0.12), P: P({ snack: 1 }, t) }; },
  ui(ctx, sc, t) {
    walkLine(ctx, t, sc.T.at, DURATION + 1, 1);
    title(ctx, t, sc.T.at + 0.2, DURATION + 1, 'THE WHOLE STORE', W / 2, 260, 80, { ls: '4px' });
    title(ctx, t, T('around') - 0.1, DURATION + 1, 'IS BUILT AROUND THE WALK', W / 2, 360, 56, { col: RLKIT.accent, ls: '2px', maxW: 1000 });
  },
};
