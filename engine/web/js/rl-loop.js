// Real kit: "Why Recessions Feed Themselves" (shorts/recession-loop). A round walnut diorama: a cream grooved ring track
// with four miniature buildings facing its centre (your house, a café, the barista's flat, a shoe shop) and little trees
// between them. Gold coins roll round the groove from building to building; when people get scared the coins slow and
// the windows go dark one by one.
'use strict';
RLKIT.accent = '#ffb86b';
RLKIT.spp = 12;
RLKIT.expo = 1.35;
RLKIT.shutter = 0.5;
RLKIT.look = { bloom: 0.45, vig: 0.3, grain: 0.016, sat: 1.06, fill: 7.0, backdrop: [0.3, 0.26, 0.24] };
RLKIT.glsl = `
#define MAXT 50.0
#define STEPS 230
// uP: 0 time, 1..4 window lights (house, café, flat, shoe shop), 5 coin glow, 6 scene dim (0..1)
// uV[0..5] coins (angle, on, -, -)
const float TR = 1.55;     // track radius
const float BR = 2.45;     // building ring radius
const float CR = 0.15;     // coin radius
const int NLIGHT = 3;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  float dim = 1.0 - 0.45*uP[6];
  if (i == 0){ L = normalize(vec3(-0.5, 0.8, 0.55)); col = vec3(3.3, 3.0, 2.6)*dim; dist = 30.0; soft = 16.0; }
  else if (i == 1){ L = normalize(vec3(0.8, 0.45, -0.5)); col = vec3(1.2, 1.5, 2.1)*dim; dist = 30.0; soft = 12.0; }
  else { L = normalize(vec3(0.2, 0.35, 0.95)); col = vec3(0.55, 0.5, 0.5)*dim; dist = 30.0; soft = 10.0; }
}
vec3 ambient(vec3 n){ return vec3(0.034, 0.031, 0.03)*(0.6 + 0.4*n.y)*(1.0 - 0.4*uP[6]); }
vec3 env(vec3 d){
  vec3 c = vec3(0.008, 0.007, 0.007) + vec3(0.026, 0.023, 0.021)*smoothstep(-0.1, 0.6, d.y);
  if (BOUNCE == 1){
    c += vec3(2.8, 2.6, 2.4)*smoothstep(0.86, 0.9, dot(d, normalize(vec3(-0.5, 0.8, 0.5))));
    c += vec3(1.5, 1.7, 2.1)*smoothstep(0.04, 0.0, abs(d.y - 0.25))*smoothstep(0.2, 0.6, d.x);
  }
  return c;
}
float relief(vec2 xz){
  float r = length(xz), a = atan(xz.y, xz.x);
  float rim = smoothstep(0.84, 0.87, r)*smoothstep(0.975, 0.945, r);
  float star = smoothstep(0.02, 0.0, r - 0.4*(0.72 + 0.28*abs(cos(a*4.0))))*smoothstep(0.08, 0.1, r);
  return 0.016*rim + 0.01*star;
}
float coin1(vec3 q){ float r = length(q.xz), a = atan(q.z, q.x);
  return sdRCyl(q, 1.0, 0.08, 0.025) + 0.004*smoothstep(0.985, 1.0, r)*sin(a*80.0) - relief(q.xz)*smoothstep(-0.03, 0.0, abs(q.y) - 0.08); }
float bAng(int k){ return PI*0.5 - float(k)*PI*0.5; }
vec3 toLocal(vec3 p, int k){
  float a = bAng(k); vec3 c = vec3(BR*cos(a), 0.1, BR*sin(a)); vec3 q = p - c;
  vec3 z = vec3(-cos(a), 0.0, -sin(a)), x = vec3(-sin(a), 0.0, cos(a));
  return vec3(dot(q, x), q.y, dot(q, z));
}
vec3 bDim(int k){ return k == 0 ? vec3(0.42, 0.3, 0.32) : k == 1 ? vec3(0.46, 0.34, 0.34) : k == 2 ? vec3(0.36, 0.6, 0.32) : vec3(0.46, 0.33, 0.34); }
float roofG(vec3 q, float w, float h, float l){ return max(max((h*abs(q.z) + w*q.y - h*w)/length(vec2(h, w)), -q.y), abs(q.x) - l); }
// facade openings: 1 window/shopfront, 2 door
float opening(int k, vec3 q, vec3 b){
  if (q.z < b.z - 0.03) return 0.0;
  float x = q.x, y = q.y;
  if (abs(x) < 0.07 && y < 0.2 && k != 2) return 2.0;
  if (k == 0) return (abs(abs(x) - 0.24) < 0.08 && abs(y - 0.38) < 0.08) ? 1.0 : 0.0;
  if (k == 2){ if (abs(x) < 0.07 && y < 0.18) return 2.0; return (abs(abs(x) - 0.17) < 0.07 && abs(fract((y - 0.28)/0.27 + 0.5) - 0.5) < 0.2 && y > 0.18 && y < 1.08) ? 1.0 : 0.0; }
  return (abs(x) > 0.11 && abs(x) < 0.4 && y > 0.1 && y < 0.42) ? 1.0 : 0.0;
}
vec2 building(vec3 p, int k){
  vec3 q = toLocal(p, k), b = bDim(k);
  float body = sdBox(q - vec3(0.0, b.y, 0.0), b) - 0.008;
  vec2 r = vec2(body, 10.0 + float(k));
  if (k == 0) r = opU(r, vec2(min(roofG(q - vec3(0.0, 2.0*b.y, 0.0), b.z + 0.06, 0.28, b.x + 0.05), sdBox(q - vec3(0.22, 2.0*b.y + 0.22, -0.08), vec3(0.05, 0.13, 0.05))), 20.0));
  else r = opU(r, vec2(sdBox(q - vec3(0.0, 2.0*b.y + 0.025, 0.0), vec3(b.x + 0.04, 0.025, b.z + 0.04)) - 0.006, 23.0));
  if (k == 1 || k == 3){
    vec3 a = q - vec3(0.0, 0.5, b.z + 0.11); a.yz = rot(-0.5)*a.yz;
    r = opU(r, vec2(sdBox(a, vec3(b.x - 0.02, 0.01, 0.13)) - 0.004, k == 1 ? 21.0 : 22.0));
  }
  return r;
}
vec2 tree(vec3 p, float a){
  vec3 c = vec3(BR*1.02*cos(a), 0.1, BR*1.02*sin(a)), q = p - c;
  float trunk = sdCyl(q - vec3(0.0, 0.18, 0.0), 0.035, 0.18);
  vec3 cq = q - vec3(0.0, 0.52, 0.0);
  float can = length(cq*vec3(1.0, 0.85, 1.0)) - 0.24;
  if (can < 0.08) can += 0.04*(fbm3(cq*14.0, 3) - 0.5);
  vec2 r = vec2(trunk, 30.0); return opU(r, vec2(can*0.8, 31.0));
}
vec2 map(vec3 p){
  vec2 res = vec2(p.y, 1.0);
  float rho = length(p.xz);
  float base = max(rho - 3.3, abs(p.y - 0.05) - 0.05) - 0.01;
  res = opU(res, vec2(base, 2.0));
  // ring track: raised cream rail with a groove down the middle
  float rail = max(abs(rho - TR) - 0.16, p.y - 0.16);
  rail = max(rail, -max(abs(rho - TR) - 0.05, 0.13 - p.y));
  res = opU(res, vec2(max(rail, 0.1 - p.y - 0.001), 3.0));
  {
    for (int k = 0; k < 4; k++) res = opU(res, building(p, k));
    for (int k = 0; k < 4; k++){ res = opU(res, tree(p, bAng(k) + 0.36)); }
  }
  {
    for (int i = 0; i < 6; i++){
      if (uV[i].y < 0.5) continue;
      float a = uV[i].x;
      vec3 r = vec3(cos(a), 0.0, sin(a)), tg = vec3(-sin(a), 0.0, cos(a));
      vec3 q = p - vec3(TR*cos(a), 0.13 + CR, TR*sin(a));
      vec2 xy = vec2(dot(q, tg), q.y); xy = rot(a*TR/CR)*xy;
      res = opU(res, vec2(coin1(vec3(xy.x, dot(q, r), xy.y)/CR)*CR, 4.0));
    }
  }
  return res;
}
float lightK(int k){ return k == 0 ? uP[1] : k == 1 ? uP[2] : k == 2 ? uP[3] : uP[4]; }
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (id < 1.5){ float g = fbm3(p*vec3(2.0, 0.0, 2.0), 4); m.alb = vec3(0.07, 0.065, 0.06)*(0.8 + 0.4*g); m.rough = 0.6; }   // studio floor
  else if (id < 2.5){                                              // walnut base, end-grain rim
    float plank = floor(p.z/0.5), pz = fract(p.z/0.5);
    float g = fbm3(vec3(p.x*0.7, plank*7.0, pz*9.0 + plank*3.0), 5), ring = 0.5 + 0.5*sin(p.z*16.0 + g*6.0);
    m.alb = vec3(0.3, 0.17, 0.09)*(0.75 + 0.35*g + 0.12*ring)*(0.9 + 0.2*h1(plank*13.0));
    m.alb *= 1.0 - 0.6*smoothstep(0.015, 0.0, min(pz, 1.0 - pz))*step(0.095, p.y);
    if (p.y < 0.09) m.alb *= 0.7;
    m.rough = 0.35 + 0.12*g; m.spec = 0.9;
  } else if (id < 3.5){ float g = fbm3(p*12.0, 3); m.alb = vec3(0.86, 0.8, 0.68)*(0.88 + 0.15*g); m.rough = 0.5;                  // painted rail
    float rho = length(p.xz); if (abs(rho - TR) < 0.055) m.alb *= 0.55; }
  else if (id < 4.5){ float wear = fbm3(p*40.0, 3); m.metal = 1.0; m.alb = vec3(1.0, 0.76, 0.33)*(0.9 + 0.12*wear); m.rough = 0.13 + 0.1*wear; m.emit = vec3(1.0, 0.7, 0.3)*uP[5]*0.35; }
  else if (id < 13.5){                                             // building walls with windows / doors
    int k = int(id - 10.0 + 0.5); vec3 q = toLocal(p, k), b = bDim(k);
    vec3 wall = k == 0 ? vec3(0.88, 0.84, 0.74) : k == 1 ? vec3(0.62, 0.24, 0.16) : k == 2 ? vec3(0.42, 0.5, 0.6) : vec3(0.8, 0.76, 0.62);
    float g = fbm3(p*10.0, 3);
    if (k == 1){ vec2 bq = vec2(q.x*22.0 + 0.5*mod(floor(q.y*40.0), 2.0), q.y*40.0); wall *= 1.0 - 0.35*smoothstep(0.1, 0.0, min(fract(bq.x), fract(bq.y))); wall *= 0.9 + 0.15*h2(ivec2(floor(bq))); }
    if (k == 2) wall *= 1.0 - 0.25*smoothstep(0.012, 0.0, abs(fract(q.y*7.4) - 0.5) - 0.48);                 // floor bands
    m.alb = wall*(0.88 + 0.2*g); m.rough = 0.75;
    float op = opening(k, q, b);
    if (op > 0.5 && q.z > b.z - 0.04){
      float L = lightK(k);
      if (op > 1.5){ m.alb = vec3(0.2, 0.1, 0.05); m.emit = vec3(1.0, 0.7, 0.4)*L*0.15; }
      else { float shelf = (k == 1 || k == 3) ? step(0.85, fract(q.y*10.0)) : 0.0;
        float goods = (k == 1 || k == 3) ? step(0.55, h2(ivec2(floor(q.x*22.0), floor(q.y*10.0)))) : 0.0;
        m.alb = vec3(0.02); m.rough = 0.05; m.spec = 1.0;
        m.emit = vec3(1.0, 0.72, 0.42)*L*(1.2 + 0.6*goods - 0.7*shelf) + vec3(0.01, 0.012, 0.02); }
    }
  }
  else if (id < 20.5){ float sh = step(0.5, fract(p.y*26.0)); m.alb = vec3(0.34, 0.14, 0.1)*(0.75 + 0.2*sh + 0.15*fbm3(p*15.0, 2)); m.rough = 0.7; }   // house roof
  else if (id < 21.5){ vec3 q = toLocal(p, 1); m.alb = mix(vec3(0.75, 0.08, 0.06), vec3(0.92, 0.9, 0.85), step(0.5, fract(q.x*6.0))); m.rough = 0.75; m.sss = 0.2; }
  else if (id < 22.5){ vec3 q = toLocal(p, 3); m.alb = mix(vec3(0.08, 0.4, 0.22), vec3(0.92, 0.9, 0.85), step(0.5, fract(q.x*6.0))); m.rough = 0.75; m.sss = 0.2; }
  else if (id < 23.5){ m.alb = vec3(0.16); m.rough = 0.5; }
  else if (id < 30.5){ m.alb = vec3(0.22, 0.13, 0.07)*(0.8 + 0.4*fbm3(p*30.0, 2)); m.rough = 0.8; }
  else { float g = fbm3(p*16.0, 4); m.alb = mix(vec3(0.08, 0.22, 0.06), vec3(0.24, 0.42, 0.1), g)*(1.0 - 0.3*uP[6]); m.rough = 0.8; m.sss = 0.4; m.sssCol = vec3(0.4, 0.8, 0.2); }
  return m;
}
`;
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const ORG = RLKIT.accent, RED = '#ff6a4d', BLUE = '#8fd0ff';
const TRK = 1.55, BR = 2.45, Q = Math.PI / 2;
function cam(pos, tgt, fov = 34, aper = 0.0) { return { pos, tgt, fov, aper, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const bAng = (k) => Q - k * Q;
const bPos = (k, y = 0.7) => [BR * Math.cos(bAng(k)), y, BR * Math.sin(bAng(k))];
const tPos = (a, y = 0.3) => [TRK * Math.cos(a), y, TRK * Math.sin(a)];
// speed of the loop (rad/s) from "round and round" on: fast, then slowing to a crawl
function speed(t) { return 2.2 * (1 - 0.55 * E(t, T('scared') - 0.2, T('to be safe') + 0.5)) * (1 - 0.6 * E(t, T('saves at once'), T('slows down') + 0.6)); }
let _sa = null;
function spin(t) {   // integrated angle since "round and round"
  const t0 = T('round and') - 0.3; if (t < t0) return 0;
  if (!_sa) { _sa = []; let a = 0; for (let x = t0; x < 80; x += 1 / 120) { _sa.push(a); a += speed(x) / 120; } }
  return _sa[Math.min(_sa.length - 1, Math.floor((t - t0) * 120))];
}
// the hero coin hops house -> café -> flat -> shoe shop -> house on its cues
function hop(t) {
  const legs = [['buy a coffee', 1], ['pays its barista', 2], ['buys new shoes', 3], ['pays its staff', 4]];
  let k = 0; for (const [c] of legs) k += E(t, T(c) - 0.15, T(c) + 0.75);
  return bAng(0) - k * Q;
}
function coins(t) {
  const v = []; for (let i = 0; i < 16; i++) v.push([0, 0, 0, 0]);
  if (t < T('round and') - 0.3) { v[0] = [t < 0.01 ? Q : hop(t) - 0.0, 1, 0, 0]; if (t < T('You buy') - 0.3) { for (let i = 0; i < 5; i++) v[i] = [Q - i * 1.256 - t * 1.6, 1, 0, 0]; } }
  else { const s = spin(t); for (let i = 0; i < 5; i++) v[i] = [Q - s - i * 1.256, 1, 0, 0]; }
  return v;
}
function lights(t) {
  const off = (c, lo = 0.12) => 1 - (1 - lo) * E(t, T(c) - 0.1, T(c) + 0.6);
  const all = 1 - 0.75 * E(t, T('saves at once') - 0.2, T('slows down') + 0.6);
  return [Math.min(all, off('scared', 0.6)), Math.min(off('cuts the'), all), Math.min(off('stops buying'), all), Math.min(off('goes quiet'), all)];
}
const P = (t, o = {}) => { const L = lights(t); return [t, ...L, o.glow ?? 0.15, o.dim ?? E(t, T('scared') - 0.2, T('to be safe') + 0.6) * 0.5 + 0.5 * E(t, T('saves at once'), T('slows down') + 0.6)]; };
const OVER = (t, k, a0 = 0.35) => cam([Math.sin(a0 + 0.03 * t) * 7.4, 5.6, Math.cos(a0 + 0.03 * t) * 7.4], [0, 0.35, 0], 36, 0.01);
// camera that looks across the ring at building k from behind the track
const AT = (k, d = 2.6, h = 1.5, side = 0.0) => { const a = bAng(k) + Math.PI + side; return cam([Math.cos(a) * d * 0.15 + Math.cos(bAng(k)) * (BR - d), h, Math.sin(a) * d * 0.15 + Math.sin(bAng(k)) * (BR - d)], bPos(k, 0.42), 34, 0.012); };
function camAt(k, d, h, side) { const a = bAng(k) + side; const b = bPos(k, 0.4); return cam([b[0] - Math.cos(a) * d, h, b[2] - Math.sin(a) * d], b, 36, 0.012); }
RLKIT.under = (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, 640); g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 640);
  const b = ctx.createLinearGradient(0, 1380, 0, 1700); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(0.5, 'rgba(0,0,0,0.5)'); b.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = b; ctx.fillRect(0, 1380, W, 320);
};
const NAMES = ['you', 'café', 'barista', 'shoe shop'];
function income(ctx, t, t0, k, s = '+$5') {   // "+$5" floating up from a building when the coin arrives
  const a = fade(t, t0, t0 + 1.4, 0.2); if (a <= 0) return; const [x, y, z] = project(bPos(k, 0.95)); if (z <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; shadowText(ctx, s, clamp(x, 160, W - 300), Math.min(y, 1180) - 60 * clamp(inv(t0, t0 + 1.4, t)), 64, ORG, { weight: 900 }); ctx.restore();
}

RLKIT.scenes.hook = {
  sfx(sc, S) { S('coin', 0.1); S('riser', 0.3); S('ding', T('economy')); },
  gl(sc, t) { const k = E(t, 0, sc.T.end); return { cam: cam([Math.sin(0.5 - 0.2 * k) * (8.2 - k), 5.2 - 0.6 * k, Math.cos(0.5 - 0.2 * k) * (8.2 - k)], [0, 0.3, 0], 36, 0.01), P: P(t), V: coins(t) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, 0.05, sc.T.end, 'THE WEIRDEST RULE', W / 2, 300, 104, { hi: [4, 5, 6, 7, 8, 9, 10, 11], stagger: 0.03 }); },
};
RLKIT.scenes.pay = {
  sfx(sc, S) { S('whoosh', sc.T.at); S('stamp', T('paycheck')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([Math.sin(0.2 + 0.1 * k) * 6.8, 4.4, Math.cos(0.2 + 0.1 * k) * 6.8], [0, 0.4, 0], 36, 0.01), P: P(t), V: coins(t) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'YOUR SPENDING', W / 2, 280, 118, { stagger: 0.03 });
    kinetic(ctx, t, T('paycheck') - 0.4, sc.T.end, "= SOMEONE'S PAYCHECK", W / 2, 410, 74, { col: ORG, bar: false, stagger: 0.02 });
  },
};
// one scene per hop: camera rides beside the coin's leg of the trip
function leg(name, k0, k1, cueC, sfx) {
  RLKIT.scenes[name] = {
    sfx(sc, S) { S('coin', T(cueC) - 0.1); S(sfx, T(cueC) + 0.8); },
    gl(sc, t) { const k = E(t, sc.T.at, sc.T.end), a = lerp(bAng(k0), bAng(k1), 0.5) + 0.1 * (k - 0.5);
      const B0 = bPos(k0, 0), B1 = bPos(k1 % 4, 0), d = [B1[0] - B0[0], B1[2] - B0[2]], m = [(B0[0] + B1[0]) / 2, (B0[2] + B1[2]) / 2], o = [m[0] * 0.25, m[1] * 0.25];
      return { cam: cam([B1[0] + d[0] * (0.85 - 0.06 * k) + o[0], 4.3, B1[2] + d[1] * (0.62 - 0.06 * k) + o[1]], [m[0] * 0.55, 0.3, m[1] * 0.55], 38, 0.004), P: P(t, { glow: 0.3 }), V: coins(t) }; },
    ui(ctx, sc, t) {
      pin3(ctx, t, sc.T.at + 0.1, sc.T.end, bPos(k0, 0.95), NAMES[k0], { dy: -260 });
      pin3(ctx, t, T(cueC) + 0.3, sc.T.end, bPos(k1 % 4, 0.95), NAMES[k1 % 4], { dy: -260 });
      income(ctx, t, T(cueC) + 0.75, k1 % 4);
    },
  };
}
leg('coffee', 0, 1, 'buy a coffee', 'bell');
leg('barista', 1, 2, 'pays its barista', 'ding');
leg('shoes', 2, 3, 'buys new shoes', 'bell');
leg('staff', 3, 4, 'pays its staff', 'ding');
RLKIT.scenes.coffee.ui = ((f) => (ctx, sc, t) => { f(ctx, sc, t); kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'YOU BUY A COFFEE', W / 2, 300, 100, { stagger: 0.025 }); })(RLKIT.scenes.coffee.ui);
RLKIT.scenes.round = {
  sfx(sc, S) { S('whoosh', sc.T.at + 0.1); S('coin', T('round and') + 0.3); S('ding', T('money goes') + 0.3); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([Math.sin(-0.3 + 0.5 * k) * 7.0, 5.8, Math.cos(-0.3 + 0.5 * k) * 7.0], [0, 0.3, 0], 36, 0.01), P: P(t, { glow: 0.35 }), V: coins(t) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'ROUND AND ROUND', W / 2, 300, 110, { hi: [0, 1, 2, 3, 4, 10, 11, 12, 13, 14], stagger: 0.03 }); },
};
RLKIT.scenes.scared = {
  sfx(sc, S) { S('riser', T('scared') - 0.4); S('lightsoff', T('to be safe') - 0.1); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([Math.sin(0.25 + 0.2 * k) * (6.6 - 0.6 * k), 4.6, Math.cos(0.25 + 0.2 * k) * (6.6 - 0.6 * k)], [0, 0.35, 0], 36, 0.01), P: P(t), V: coins(t) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, T('scared') - 0.2, sc.T.end, 'EVERYONE GETS SCARED', W / 2, 290, 84, { col: BLUE, bar: false, stagger: 0.02 });
    kinetic(ctx, t, T('stops spending') - 0.1, sc.T.end, 'STOPS SPENDING', W / 2, 410, 96, { stagger: 0.025 });
  },
};
RLKIT.scenes.cut = {
  sfx(sc, S) { S('lightsoff', T('cuts the') + 0.1); S('stamp', T('hours')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: camAt(1, 3.6 - 0.3 * k, 2.3, -0.3), P: P(t), V: coins(t) }; },
  ui(ctx, sc, t) {
    pin3(ctx, t, sc.T.at + 0.1, sc.T.end, bPos(1, 0.95), 'café', { dx: -230, dy: -30 });
    kinetic(ctx, t, T('earns less') - 0.2, sc.T.end, 'EARNS LESS', W / 2, 290, 116, { col: RED, bar: false, stagger: 0.03 });
    stamp(ctx, t, T('hours') - 0.1, sc.T.end + 0.1, 'HOURS CUT', W / 2, 440, { size: 80, col: RED, rot: 0.04 });
  },
};
RLKIT.scenes.quiet = {
  sfx(sc, S) { S('lightsoff', T('stops buying') + 0.1); S('lightsoff', T('goes quiet') + 0.1); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); const B0 = bPos(2, 0), B1 = bPos(3, 0), d = [B1[0] - B0[0], B1[2] - B0[2]], m = [(B0[0] + B1[0]) / 2, (B0[2] + B1[2]) / 2];
    return { cam: cam([B1[0] + d[0] * (0.85 - 0.06 * k) + m[0] * 0.25, 4.3, B1[2] + d[1] * (0.85 - 0.06 * k) + m[1] * 0.25], [m[0] * 0.55, 0.3, m[1] * 0.55], 38, 0.004), P: P(t), V: coins(t) }; },
  ui(ctx, sc, t) {
    pin3(ctx, t, sc.T.at + 0.1, sc.T.end, bPos(2, 1.3), 'barista', { dy: -120 });
    pin3(ctx, t, T('goes quiet') - 0.2, sc.T.end, bPos(3, 0.95), 'shoe shop', { dy: -280 });
    kinetic(ctx, t, sc.T.at + 0.05, T('shoe shop goes') - 0.15, 'NO NEW SHOES', W / 2, 300, 110, { bar: false, stagger: 0.03 });
    kinetic(ctx, t, T('shoe shop goes') - 0.1, sc.T.end, 'QUIET TOO', W / 2, 300, 120, { col: BLUE, bar: false, stagger: 0.03 });
  },
};
RLKIT.scenes.smart = {
  sfx(sc, S) { S('ding', T('one person')); S('whoosh', T('everybody')); S('lightsoff', T('slows down')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([Math.sin(0.1 + 0.4 * k) * (7.6 - 0.8 * k), 6.0 - 0.6 * k, Math.cos(0.1 + 0.4 * k) * (7.6 - 0.8 * k)], [0, 0.3, 0], 36, 0.01), P: P(t), V: coins(t) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, T('everybody') - 0.15, 'ONE PERSON SAVING: SMART', W / 2, 300, 70, { hi: [20, 21, 22, 23, 24], stagger: 0.015 });
    kinetic(ctx, t, T('everybody') - 0.1, sc.T.end, 'EVERYBODY SAVING:', W / 2, 270, 86, { bar: false, stagger: 0.02 });
    kinetic(ctx, t, T('loop') - 0.1, sc.T.end, 'THE LOOP SLOWS', W / 2, 390, 96, { col: RED, bar: false, stagger: 0.025 });
  },
};
RLKIT.scenes.paradox = {
  sfx(sc, S) { S('stamp', T('paradox')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: camAt(0, 3.8 - 0.3 * k, 2.4, 0.35), P: P(t), V: coins(t) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, T('paradox') - 0.15, sc.T.end, 'THE PARADOX OF THRIFT', W / 2, 300, 82, { hi: [4, 5, 6, 7, 8, 9, 10], stagger: 0.02 }); },
};
RLKIT.scenes.end = {
  sfx(sc, S) { S('stamp', T('recession') + 0.1); },
  gl(sc, t) { const k = E(t, sc.T.at, DURATION); return { cam: cam([Math.sin(0.5 + 0.3 * k) * (7.0 + 1.6 * k), 4.8 + 1.4 * k, Math.cos(0.5 + 0.3 * k) * (7.0 + 1.6 * k)], [0, 0.3, 0], 36, 0.01), P: P(t), V: coins(t) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, DURATION + 1, 'A RECESSION', W / 2, 280, 120, { col: RED, bar: false, stagger: 0.03 });
    kinetic(ctx, t, T('feeds itself') - 0.1, DURATION + 1, 'FEEDS ITSELF', W / 2, 410, 100, { stagger: 0.03 });
  },
};
