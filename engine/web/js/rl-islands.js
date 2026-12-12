// Real kit: "Why Countries Trade" (shorts/trade-islands). Two sandy islands in a sunlit turquoise sea, with shore foam,
// grassy crowns and leaning palms. Big Island has a wooden fish crate and a coconut pile, Small Island likewise; the piles
// grow and shrink as each island specialises, and a little wooden rowboat carries the swap across. Ends at golden hour.
'use strict';
RLKIT.accent = '#ffd45c';
RLKIT.spp = 12;
RLKIT.expo = 1.3;
RLKIT.shutter = 0.5;
RLKIT.look = { bloom: 0.38, vig: 0.24, grain: 0.014, sat: 1.08, fill: 6.0, backdrop: [0.42, 0.62, 0.86] };
RLKIT.glsl = `
#define MAXT 60.0
#define STEPS 240
// uP: 0 time, 1 fish on Big, 2 coconuts on Big, 3 fish on Small, 4 coconuts on Small, 5 boat progress (0 Big .. 1 Small),
//     6 boat shown, 7 golden hour (0..1)
const vec3 IB = vec3(-1.8, 0.0, -0.4); const float RB = 1.5, HB = 0.5;
const vec3 IS = vec3(1.9, 0.0, 0.6);  const float RS = 0.95, HS = 0.36;
const int NLIGHT = 2;
vec3 sunDir(){ return normalize(mix(vec3(-0.5, 0.75, 0.45), vec3(-0.75, 0.22, 0.6), uP[7])); }
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  if (i == 0){ L = sunDir(); col = mix(vec3(4.2, 3.9, 3.4), vec3(4.0, 2.4, 1.2), uP[7]); dist = 40.0; soft = 28.0; }
  else { L = normalize(vec3(0.6, 0.5, -0.6)); col = mix(vec3(0.6, 0.8, 1.1), vec3(0.5, 0.45, 0.6), uP[7]); dist = 40.0; soft = 8.0; }
}
vec3 ambient(vec3 n){ return mix(vec3(0.05, 0.07, 0.1), vec3(0.07, 0.05, 0.05), uP[7])*(0.55 + 0.45*n.y); }
vec3 sky(vec3 d){
  vec3 zen = mix(vec3(0.18, 0.38, 0.75), vec3(0.2, 0.22, 0.45), uP[7]), hor = mix(vec3(0.7, 0.85, 1.0), vec3(1.2, 0.6, 0.3), uP[7]);
  vec3 c = mix(hor, zen, smoothstep(0.0, 0.5, d.y));
  float s = max(dot(d, sunDir()), 0.0);
  c += mix(vec3(1.0, 0.9, 0.7), vec3(1.4, 0.6, 0.2), uP[7])*(pow(s, 600.0)*30.0 + pow(s, 12.0)*0.35);
  float cl = smoothstep(0.55, 0.8, fbm3(vec3(d.xz/(d.y + 0.15)*1.6, 1.0), 4))*smoothstep(0.02, 0.2, d.y);
  return mix(c, mix(vec3(1.0), vec3(1.2, 0.75, 0.55), uP[7]), cl*0.6);
}
vec3 env(vec3 d){ return d.y < 0.0 ? vec3(0.02, 0.08, 0.1) : sky(d)*(BOUNCE == 1 ? 1.0 : 0.6); }
float sdEll(vec3 p, vec3 r){ float k0 = length(p/r), k1 = length(p/(r*r)); return k0*(k0 - 1.0)/k1; }
float isl(vec3 p, vec3 c, float R, float H){
  vec3 q = p - c - vec3(0.0, -0.05, 0.0);
  float a = atan(q.z, q.x), wob = 1.0 + 0.07*sin(a*3.0 + c.x) + 0.05*sin(a*7.0 + c.z*3.0);
  float d = sdEll(q, vec3(R*wob, H, R*wob*0.85));
  return max(d, -p.y - 0.4);
}
float islands(vec3 p){ return min(isl(p, IB, RB, HB), isl(p, IS, RS, HS)); }
float waves(vec2 xz){ float t = uP[0];
  return 0.012*sin(xz.x*3.1 + t*1.4) + 0.009*sin(xz.y*4.3 - t*1.1 + xz.x) + 0.006*sin((xz.x + xz.y)*7.0 + t*2.3); }
float topY(vec3 c, float R, float H, vec2 xz){ vec2 d = (xz - c.xz)/vec2(R, R*0.85); return H*sqrt(max(0.0, 1.0 - dot(d, d))) - 0.05; }
// palm: curved ringed trunk + drooping fronds
float palm(vec3 p, vec3 base, vec2 lean, float h, out float isLeaf){
  isLeaf = 0.0;
  vec3 q = p - base;
  float d = 1e5;
  vec3 prev = vec3(0.0);
  for (int i = 1; i <= 6; i++){
    float u = float(i)/6.0; vec3 cur = vec3(lean.x*h*u*u, h*u, lean.y*h*u*u);
    vec3 pa = q - prev, ba = cur - prev; float k = clamp(dot(pa, ba)/dot(ba, ba), 0.0, 1.0);
    d = min(d, length(pa - ba*k) - mix(0.045, 0.03, u));
    prev = cur;
  }
  vec3 top = vec3(lean.x*h, h, lean.y*h);
  float lf = 1e5;
  for (int i = 0; i < 7; i++){
    float a = float(i)*TAU/7.0 + 0.4;
    vec3 dir = vec3(cos(a), 0.0, sin(a));
    vec3 lq = q - top - dir*0.26 - vec3(0.0, -0.06, 0.0);
    lq.xz = rot(a)*lq.xz;
    lq.xy = rot(-0.35 - 0.6*lq.x)*lq.xy;
    lf = min(lf, sdEll(lq, vec3(0.3, 0.012, 0.075*(1.0 - 0.6*abs(lq.x)/0.3))));
  }
  for (int i = 0; i < 3; i++){ float a = float(i)*2.1; d = min(d, length(q - top - vec3(0.05*cos(a), -0.06, 0.05*sin(a))) - 0.045); }
  if (lf < d){ isLeaf = 1.0; return lf; }
  return d;
}
float fish(vec3 q){                // fish lying along x, belly down
  float b = sdEll(q, vec3(0.1, 0.03, 0.036));
  vec3 t = q - vec3(-0.12, 0.0, 0.0); float tail = max(sdBox(t, vec3(0.03, 0.025, 0.006)), abs(t.y) - 0.6*(t.x + 0.035) - 0.0);
  return min(b, max(sdBox(t, vec3(0.03, 0.035, 0.006)), -t.x - 0.03 + abs(t.y)*0.8));
}
vec3 crateB(){ return vec3(IB.x + 0.35, topY(IB, RB, HB, IB.xz + vec2(0.35, 0.3)), IB.z + 0.3); }
vec3 crateS(){ return vec3(IS.x - 0.32, topY(IS, RS, HS, IS.xz + vec2(-0.32, 0.05)), IS.z + 0.05); }
vec3 cocoB(){ return vec3(IB.x - 0.45, topY(IB, RB, HB, IB.xz + vec2(-0.45, 0.35)), IB.z + 0.35); }
vec3 cocoS(){ return vec3(IS.x + 0.12, topY(IS, RS, HS, IS.xz + vec2(0.12, 0.25)), IS.z + 0.25); }
float crate(vec3 q){ float o = sdBox(q - vec3(0.0, 0.07, 0.0), vec3(0.24, 0.07, 0.17)) - 0.005; return max(o, -sdBox(q - vec3(0.0, 0.1, 0.0), vec3(0.22, 0.07, 0.15))); }
float fishPile(vec3 p, vec3 c, float n){
  if (n <= 0.0) return 1e5; vec3 q = p - c; if (sdBox(q - vec3(0.0, 0.15, 0.0), vec3(0.26, 0.2, 0.2)) > 0.05) return sdBox(q - vec3(0.0, 0.15, 0.0), vec3(0.26, 0.2, 0.2));
  float d = 1e5;
  for (int i = 0; i < 14; i++){ float fi = float(i); if (fi >= n) break;
    float layer = floor(fi/5.0), j = mod(fi, 5.0);
    vec3 f = q - vec3((h1(fi*3.0) - 0.5)*0.12, 0.05 + layer*0.045, -0.12 + j*0.06 + layer*0.02);
    f.xz = rot((h1(fi*7.0) - 0.5)*0.6 + layer*0.4)*f.xz;
    d = min(d, fish(f)); }
  return d;
}
float cocoPile(vec3 p, vec3 c, float n){
  if (n <= 0.0) return 1e5; vec3 q = p - c; float bb = length(q - vec3(0.0, 0.1, 0.0)) - 0.35; if (bb > 0.05) return bb;
  float d = 1e5;
  for (int i = 0; i < 14; i++){ float fi = float(i); if (fi >= n) break;
    float layer = fi < 7.0 ? 0.0 : fi < 11.0 ? 1.0 : 2.0, j = fi - (layer == 0.0 ? 0.0 : layer == 1.0 ? 7.0 : 11.0);
    float cnt = layer == 0.0 ? 7.0 : layer == 1.0 ? 4.0 : 3.0, r = layer == 0.0 ? 0.15 : layer == 1.0 ? 0.08 : 0.03;
    float a = j*TAU/cnt + layer;
    d = min(d, length(q - vec3(r*cos(a), 0.065 + layer*0.1, r*sin(a))) - 0.068); }
  return d;
}
vec3 boatPos(){ vec3 a = vec3(-0.5, 0.0, 0.35), b = vec3(1.05, 0.0, 0.7); vec3 m = mix(a, b, smoothstep(0.0, 1.0, uP[5])); m.z += 0.35*sin(uP[5]*PI); return m; }
vec2 map(vec3 p){
  vec2 res = vec2(p.y - waves(p.xz), 1.0);
  float il = islands(p);
  res = opU(res, vec2(il, 2.0));
  float leaf;
  float pt = palm(p, vec3(IB.x - 0.2, topY(IB, RB, HB, IB.xz + vec2(-0.2, -0.3)) - 0.02, IB.z - 0.3), vec2(0.18, 0.05), 1.25, leaf);
  res = opU(res, vec2(pt, leaf > 0.5 ? 5.0 : 4.0));
  pt = palm(p, vec3(IB.x + 0.55, topY(IB, RB, HB, IB.xz + vec2(0.55, -0.35)) - 0.02, IB.z - 0.35), vec2(0.28, -0.1), 1.0, leaf);
  res = opU(res, vec2(pt, leaf > 0.5 ? 5.0 : 4.0));
  pt = palm(p, vec3(IS.x + 0.1, topY(IS, RS, HS, IS.xz + vec2(0.1, -0.2)) - 0.02, IS.z - 0.2), vec2(-0.25, 0.1), 0.95, leaf);
  res = opU(res, vec2(pt, leaf > 0.5 ? 5.0 : 4.0));
  pt = palm(p, vec3(IS.x + 0.45, topY(IS, RS, HS, IS.xz + vec2(0.45, 0.1)) - 0.02, IS.z + 0.1), vec2(0.2, 0.15), 0.75, leaf);
  res = opU(res, vec2(pt, leaf > 0.5 ? 5.0 : 4.0));
  res = opU(res, vec2(crate(p - crateB()), 6.0));
  res = opU(res, vec2(crate(p - crateS()), 6.0));
  res = opU(res, vec2(fishPile(p, crateB(), uP[1]), 7.0));
  res = opU(res, vec2(fishPile(p, crateS(), uP[3]), 7.0));
  res = opU(res, vec2(cocoPile(p, cocoB(), uP[2]), 8.0));
  res = opU(res, vec2(cocoPile(p, cocoS(), uP[4]), 8.0));
  if (uP[6] > 0.5){
    vec3 bp = boatPos(); vec3 q = p - bp - vec3(0.0, 0.02 + 0.01*sin(uP[0]*2.0), 0.0);
    float yaw = atan(0.7 - 0.35, 1.55) - 0.6*cos(uP[5]*PI); q.xz = rot(yaw)*q.xz;
    float hull = max(sdEll(q, vec3(0.34, 0.12, 0.13)), q.y - 0.05);
    hull = max(hull, -max(sdEll(q - vec3(0.0, 0.015, 0.0), vec3(0.315, 0.1, 0.11)), q.y - 0.2));
    hull = min(hull, sdBox(q - vec3(0.0, 0.0, 0.0), vec3(0.015, 0.045, 0.11)));
    res = opU(res, vec2(hull, 9.0));
    res = opU(res, vec2(min(fishPile(p, bp + vec3(0.0, -0.06, 0.0), 0.0), crate(q*vec3(1.6) - vec3(0.12, -0.06, 0.0)*1.6)/1.6), 6.0));
    float cargo = min(fish(q - vec3(0.09, 0.0, 0.0)), fish(q - vec3(0.09, 0.03, 0.03)));
    res = opU(res, vec2(cargo, 7.0));
    res = opU(res, vec2(min(length(q - vec3(-0.14, 0.0, 0.0)) - 0.055, length(q - vec3(-0.15, 0.0, 0.07)) - 0.055), 8.0));
  }
  return res;
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (id < 1.5){                                                   // sea: deep teal, turquoise shallows, shore foam
    float il = islands(vec3(p.x, -0.02, p.z));
    float sh = smoothstep(0.55, 0.0, il);
    m.alb = mix(vec3(0.01, 0.07, 0.11), vec3(0.08, 0.42, 0.42), sh);
    m.rough = 0.04; m.spec = 1.0; m.sss = 0.3*sh; m.sssCol = vec3(0.3, 0.9, 0.8);
    float foam = smoothstep(0.07, 0.0, il - 0.03*fbm3(vec3(p.xz*9.0, uP[0]*0.4), 3) - 0.02*sin(uP[0]*1.5 + p.x*4.0));
    m.alb = mix(m.alb, vec3(0.9, 0.93, 0.95), foam*0.85); m.rough = mix(m.rough, 0.6, foam);
  } else if (id < 2.5){                                            // sand + grassy crown + wet edge
    float g = fbm3(p*vec3(8.0, 8.0, 8.0), 4), ripple = 0.5 + 0.5*sin(p.x*40.0 + 4.0*noise3(p*3.0));
    m.alb = vec3(0.86, 0.74, 0.52)*(0.85 + 0.2*g + 0.05*ripple); m.rough = 0.85;
    float wet = smoothstep(0.05, 0.0, p.y); m.alb *= 1.0 - 0.4*wet; m.rough -= 0.4*wet;
    float hy = p.y/(length(p.xz - IB.xz) < RB*1.2 ? HB : HS);
    float grass = smoothstep(0.55, 0.75, hy + 0.25*fbm3(p*5.0, 3));
    m.alb = mix(m.alb, vec3(0.2, 0.42, 0.1)*(0.7 + 0.5*fbm3(p*30.0, 3)), grass); m.sss = 0.2*grass; m.sssCol = vec3(0.4, 0.9, 0.2);
  } else if (id < 4.5){ float ring = smoothstep(0.3, 0.5, abs(fract(p.y*28.0) - 0.5)); m.alb = vec3(0.4, 0.3, 0.2)*(0.7 + 0.3*ring + 0.2*fbm3(p*30.0, 2)); m.rough = 0.8; }   // trunk
  else if (id < 5.5){ float rib = smoothstep(0.4, 0.5, abs(fract(atan(p.z, p.x)*20.0) - 0.5)); m.alb = mix(vec3(0.08, 0.3, 0.06), vec3(0.2, 0.48, 0.1), fbm3(p*12.0, 3))*(0.85 + 0.2*rib); m.rough = 0.55; m.sss = 0.6; m.sssCol = vec3(0.5, 1.0, 0.3); }
  else if (id < 6.5){ float pl = step(0.85, fract(p.y*30.0 + 0.3)); float g = fbm3(vec3(p.x*30.0, p.y*4.0, p.z*30.0), 3); m.alb = vec3(0.45, 0.3, 0.17)*(0.75 + 0.35*g)*(1.0 - 0.5*pl); m.rough = 0.8; }   // crate slats
  else if (id < 7.5){ float g = noise3(p*60.0); m.alb = mix(vec3(0.75, 0.78, 0.82), vec3(0.25, 0.32, 0.42), smoothstep(-0.2, 0.6, n.y)); m.alb *= 0.9 + 0.15*g; m.metal = 0.6; m.rough = 0.25; }   // fish
  else if (id < 8.5){ float f = fbm3(p*70.0, 3); m.alb = vec3(0.32, 0.2, 0.1)*(0.6 + 0.6*f); m.rough = 0.9; }        // coconut husk
  else { float pl = step(0.85, fract(p.y*40.0)); float g = fbm3(vec3(p.x*20.0, p.y*3.0, p.z*20.0), 3); m.alb = vec3(0.55, 0.32, 0.17)*(0.75 + 0.3*g)*(1.0 - 0.35*pl); if (n.y > 0.7 && p.y < 0.06) m.alb *= 0.6; m.rough = 0.6; }   // boat
  return m;
}
`;
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const YEL = RLKIT.accent, BLUE = '#8fe3ff', RED = '#ff7a5c', GRN = '#9cf08a';
function cam(pos, tgt, fov = 34, aper = 0.0) { return { pos, tgt, fov, aper, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const IB = [-1.8, 0, -0.4], IS = [1.9, 0, 0.6];
// piles over the film: before trade both islands make a bit of both; then they specialise
function piles(t) {
  const sp = E(t, T('fishes all day') - 0.3, T('fishes all day') + 1.0), sc = E(t, T('picks coconuts') - 0.3, T('picks coconuts') + 1.0);
  const sw = E(t, T('swap') - 0.2, T('swap') + 1.6);
  const fB = lerp(6, 13, sp) - 3 * sw, cB = lerp(5, 0, sp) + 3 * sw, fS = lerp(2, 0, sc) + 3 * sw, cS = lerp(6, 13, sc) - 3 * sw;
  return [fB, cB, fS, cS];
}
const boatXZ = (u) => { const e = u * u * (3 - 2 * u); return [lerp(-0.5, 1.05, e), lerp(0.35, 0.7, e) + 0.35 * Math.sin(u * Math.PI)]; };
const boat = (t) => { const a = T('swap') - 0.3, b = T('Together') + 0.4; return t > a - 0.5 && t < b + 1.5 ? [clamp(inv(a, b, t)), 1] : [0, 0]; };
const P = (t, o = {}) => { const [fB, cB, fS, cS] = piles(t), [bp, bs] = boat(t); return [t, fB, cB, fS, cS, bp, o.boat ?? bs, o.gold ?? E(t, T("It's why") - 0.5, DURATION)]; };
const AERIAL = (t, k, r = 7.6, h = 4.6, a0 = 0.15) => cam([Math.sin(a0 + 0.05 * k) * r * 1.45, h * 1.6, Math.cos(a0 + 0.05 * k) * r * 1.45 + 0.6], [0.1, -0.2, 0.2], 38, 0.008);
RLKIT.under = (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, 660); g.addColorStop(0, 'rgba(0,10,30,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 660);
  const b = ctx.createLinearGradient(0, 1380, 0, 1700); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(0.5, 'rgba(0,10,30,0.5)'); b.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = b; ctx.fillRect(0, 1380, W, 320);
};
// per-hour output table
function table(ctx, t, t0, t1, rows, o = {}) {
  const a = fade(t, t0, t1, 0.3); if (a <= 0) return;
  const x = W / 2, y = o.y ?? 560, w = 820, rh = 86, h = 110 + rh * rows.length;
  ctx.save(); ctx.globalAlpha *= a; card(ctx, x, y + h / 2 - 40, w, h, 1);
  shadowText(ctx, o.head ?? 'IN ONE HOUR', x - w / 2 + 40, y, 28, '#cfe3ee', { align: 'left', weight: 700, ls: '4px' });
  shadowText(ctx, 'FISH', x + 120, y, 30, '#cfe3ee', { weight: 800, ls: '3px' }); shadowText(ctx, 'COCONUTS', x + 290, y, 30, '#cfe3ee', { weight: 800, ls: '3px' });
  rows.forEach((r, i) => { const ra = clamp(inv(r.at, r.at + 0.3, t)); if (ra <= 0) return; const ry = y + 80 + i * rh;
    ctx.save(); ctx.globalAlpha *= ra; shadowText(ctx, r.name, x - w / 2 + 40, ry, 44, '#fff', { align: 'left', weight: 800 });
    shadowText(ctx, r.a, x + 120, ry, 54, r.ca ?? YEL, { weight: 900 }); shadowText(ctx, r.b, x + 290, ry, 54, r.cb ?? YEL, { weight: 900 }); ctx.restore(); });
  ctx.restore();
}

RLKIT.scenes.hook = {
  sfx(sc, S) { S('waves', 0.05); S('riser', T('everything') - 0.6); S('stamp', T('everything')); },
  gl(sc, t) { const k = E(t, 0, sc.T.end); return { cam: cam([0.6 - 0.8 * k, 5.6 + 1.6 * k, 9.4 + 1.2 * k], [0.0, -0.2, 0.2], 38, 0.008), P: P(t) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, 0.05, T('even when') - 0.15, 'WHY TRADE?', W / 2, 300, 140, { stagger: 0.04 });
    kinetic(ctx, t, T('even when') - 0.1, sc.T.end, 'IF YOU’RE BETTER', W / 2, 270, 104, { bar: false, stagger: 0.025 });
    kinetic(ctx, t, T('everything') - 0.2, sc.T.end, 'AT EVERYTHING?', W / 2, 395, 104, { hi: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12], stagger: 0.025 });
  },
};
RLKIT.scenes.two = {
  sfx(sc, S) { S('whoosh', sc.T.at); S('blip', T('two islands') + 0.2); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: AERIAL(t, k, 8.2 - 0.5 * k, 5.2), P: P(t) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'TWO ISLANDS', W / 2, 300, 130, { stagger: 0.03 });
    pin3(ctx, t, T('two islands'), sc.T.end, [IB[0], 0.6, IB[2]], 'Big Island', { dy: -260, dx: 40 });
    pin3(ctx, t, T('two islands') + 0.3, sc.T.end, [IS[0], 0.4, IS[2]], 'Small Island', { dy: 260, dx: -80 });
  },
};
RLKIT.scenes.faster = {
  sfx(sc, S) { S('splash', T('catching fish')); S('thunk', T('picking coconuts')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([-1.0 + 0.4 * k, 2.6, 3.8 - 0.2 * k], [-1.55, 0.35, -0.1], 36, 0.008), P: P(t) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'BIG ISLAND IS FASTER', W / 2, 300, 88, { stagger: 0.02 });
    table(ctx, t, T('catching fish') - 0.3, sc.T.end + 0.2, [{ name: 'Big', a: '6', b: '3', at: T('catching fish') - 0.1 }, { name: 'Small', a: '1', b: '2', at: T('picking coconuts') - 0.1, ca: '#fff', cb: '#fff' }], { y: 470 });
  },
};
RLKIT.scenes.why = {
  sfx(sc, S) { S('whoosh', sc.T.at); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: AERIAL(t, k, 7.8, 4.4, -0.1), P: P(t) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'SO WHY TRADE?', W / 2, 300, 120, { stagger: 0.03 }); },
};
RLKIT.scenes.hour = {
  sfx(sc, S) { S('blip', T('climbing trees')); S('stamp', T('not spent')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([-2.6 + 0.3 * k, 1.5, 2.2 - 0.2 * k], [-2.0, 0.9, -0.7], 36, 0.008), P: P(t) }; },
  ui(ctx, sc, t) {
    ring(ctx, t, sc.T.at + 0.2, sc.T.end, W / 2, 560, 120, { label: '1 hour' });
    title(ctx, t, T('climbing trees') - 0.1, sc.T.end, '3 coconuts climbing trees', W / 2, 800, 60, { col: YEL });
    title(ctx, t, T('not spent') - 0.1, sc.T.end, '= 6 fish NOT caught', W / 2, 890, 60, { col: RED });
    kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'EVERY HOUR COUNTS', W / 2, 300, 96, { stagger: 0.02 });
  },
};
RLKIT.scenes.amazing = {
  sfx(sc, S) { S('splash', T('amazing') + 0.1); S('blip', T('a little')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([-0.4 + 0.3 * k, 2.4, 3.6 - 0.2 * k], [-1.4, 0.4, -0.2], 36, 0.008), P: P(t) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'BIG ISLAND VS SMALL', W / 2, 290, 88, { stagger: 0.02 });
    meter(ctx, t, T('amazing') - 0.1, sc.T.end + 0.2, W / 2, 480, 760, 1.0, 'fish', { val: () => '6× better', col: GRN });
    meter(ctx, t, T('a little') - 0.1, sc.T.end + 0.2, W / 2, 660, 760, 0.25, 'coconuts', { val: () => '1.5× better', col: YEL });
  },
};
RLKIT.scenes.fish = {
  sfx(sc, S) { S('splash', sc.T.at + 0.3); S('splash', sc.T.at + 0.9, { gain: -4 }); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([-1.0 + 0.2 * k, 1.35, 1.6 - 0.15 * k], [-1.45, 0.48, -0.1], 34, 0.006), P: P(t) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'BIG ISLAND: FISH', W / 2, 300, 104, { hi: [12, 13, 14, 15], stagger: 0.025 }); },
};
RLKIT.scenes.coco = {
  sfx(sc, S) { S('thunk', sc.T.at + 0.3); S('thunk', sc.T.at + 0.8); S('thunk', sc.T.at + 1.2); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([2.6 - 0.2 * k, 1.2, 2.3 - 0.15 * k], [2.0, 0.45, 0.75], 34, 0.006), P: P(t) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'SMALL ISLAND: COCONUTS', W / 2, 300, 78, { hi: [14, 15, 16, 17, 18, 19, 20, 21, 22], stagger: 0.02 }); },
};
RLKIT.scenes.swap = {
  sfx(sc, S) { S('boat', T('swap') + 0.1); S('waves', T('swap') + 0.6, { gain: -6 }); },
  gl(sc, t) { const b = boatXZ(boat(t)[0]); return { cam: cam([b[0] + 0.5, 1.9, b[1] + 2.6], [b[0], 0.05, b[1]], 36, 0.008), P: P(t, { boat: 1 }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'THEN THEY SWAP', W / 2, 300, 112, { stagger: 0.03 }); },
};
RLKIT.scenes.both = {
  sfx(sc, S) { S('ding', T('more of both')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: AERIAL(t, k, 7.4 - 0.4 * k, 4.3, 0.25), P: P(t) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'MORE OF BOTH', W / 2, 290, 124, { stagger: 0.03 });
    table(ctx, t, sc.T.at + 0.3, sc.T.end + 0.2, [{ name: 'Before', a: '40', b: '14', at: sc.T.at + 0.3, ca: '#fff', cb: '#fff' }, { name: 'After', a: '48', b: '16', at: T('more of both') - 0.2, ca: GRN, cb: GRN }], { y: 450, head: 'TOTAL, ONE DAY' });
  },
};
RLKIT.scenes.comp = {
  sfx(sc, S) { S('stamp', T('comparative') + 0.1); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: AERIAL(t, k, 6.6 - 0.4 * k, 3.4, -0.25), P: P(t) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, T('comparative') - 0.15, sc.T.end, 'COMPARATIVE', W / 2, 280, 124, { stagger: 0.03 });
    kinetic(ctx, t, T('advantage') - 0.1, sc.T.end, 'ADVANTAGE', W / 2, 410, 124, { hi: [0, 1, 2, 3, 4, 5, 6, 7, 8], bar: false, stagger: 0.03 });
  },
};
RLKIT.scenes.ricardo = {
  sfx(sc, S) { S('blip', sc.T.at + 0.2); S('ding', T('back in') + 0.3); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([1.4 - 0.4 * k, 1.0, 2.6], [1.7, 0.6, 0.4], 34, 0.008), P: P(t) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'DAVID RICARDO', W / 2, 290, 116, { stagger: 0.03 });
    title(ctx, t, T('back in') - 0.1, sc.T.end, '1817', W / 2, 440, 110, { col: YEL });
    title(ctx, t, T('back in') + 0.3, sc.T.end, 'On the Principles of Political Economy', W / 2, 540, 40, { col: '#e8f3ff' });
  },
};
RLKIT.scenes.phone = {
  sfx(sc, S) { S('whoosh', sc.T.at); S('ding', T('half the planet')); },
  gl(sc, t) { const k = E(t, sc.T.at, DURATION); return { cam: cam([0.3 - 0.6 * k, 4.0 + 4.0 * k, 7.6 + 3.6 * k], [0.0, -0.1, 0.2], 38, 0.008), P: P(t) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, DURATION + 1, 'YOUR PHONE', W / 2, 280, 124, { stagger: 0.03 });
    kinetic(ctx, t, T('half the planet') - 0.2, DURATION + 1, 'BUILT BY HALF THE PLANET', W / 2, 400, 76, { col: YEL, bar: false, stagger: 0.02 });
  },
};
