// Real kit: "Where Did Trillions of Dollars Just Go?" (shorts/market-vanish). A glass 3D candlestick chart that collapses,
// then a 10x10x10 gold cube of 1,000 shares: one block is sold and a price ripple runs through all the rest. Ends on a paper price tag.
'use strict';
RLKIT.accent = '#ffd166';
RLKIT.spp = 12;
RLKIT.look = { bloom: 0.42, vig: 0.32, grain: 0.016, sat: 1.05 };

RLKIT.glsl = `
#define MAXT 70.0
#define STEPS 200
// uScene 0 chart, 1 cube, 2 tag. uP: 0 fall, 1 price wave 0..1, 2 build 0..1, 3 time, 4 tag swing, 5 hole, 6 glow on corner block
// uV[0].xyz sold block position, w on
const int NLIGHT = 2;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  if (i == 0){ L = normalize(vec3(-0.45, 0.8, 0.5)); col = vec3(3.0, 2.8, 2.5); dist = 40.0; soft = 8.0; }
  else { L = normalize(vec3(0.7, 0.35, -0.5)); col = vec3(0.8, 1.0, 1.4); dist = 40.0; soft = 9.0; }
}
vec3 ambient(vec3 n){ return mix(vec3(0.03, 0.035, 0.05), vec3(0.11, 0.12, 0.15), 0.5 + 0.5*n.y); }
float box2(vec2 q, vec2 b, float s){ vec2 d = abs(q) - b; return 1.0 - smoothstep(-s, s, max(d.x, d.y)); }
float softbox(vec3 d, vec3 c, vec2 size, float s){
  float k = dot(d, c); if (k <= 0.0) return 0.0;
  vec3 r = normalize(cross(abs(c.y) > 0.9 ? vec3(0.0,0.0,1.0) : vec3(0.0,1.0,0.0), c)); vec3 u = cross(c, r);
  return box2(vec2(dot(d, r), dot(d, u))/k, size, s);
}
vec3 env(vec3 d){
  vec3 c = mix(vec3(0.05, 0.055, 0.075), vec3(0.03, 0.035, 0.055), smoothstep(0.0, 0.9, d.y));
  if (BOUNCE == 1){
    c += vec3(0.3, 0.28, 0.25)*smoothstep(0.0, 0.7, d.y);
    c += vec3(9.0, 8.2, 7.0)*softbox(d, normalize(vec3(-0.5, 0.8, 0.55)), vec2(0.7, 0.45), 0.08);
    c += vec3(3.0, 3.6, 4.5)*softbox(d, normalize(vec3(0.9, 0.3, 0.4)), vec2(0.2, 0.8), 0.05);
    c += vec3(2.0, 1.8, 1.5)*softbox(d, normalize(vec3(-0.8, 0.1, 0.7)), vec2(0.15, 0.6), 0.05);
  }
  return c;
}
float closeAt(float i){
  float up = 2.6 + 0.16*(i + 14.0) + 0.34*sin(i*1.7) + 0.22*sin(i*0.63 + 1.0);
  return up*mix(1.0, 0.13, smoothstep(5.0, 13.0, i)*uP[0]);
}
vec3 candleCell(vec3 p, float i, out float hb){
  float a = closeAt(i - 1.0), b = closeAt(i); hb = max(abs(a - b)*0.5, 0.05);
  return vec3(p.x - i*0.62, p.y - 0.5*(a + b), p.z);
}
float candles(vec3 p, out float red){
  float i0 = clamp(floor(p.x/0.62 + 0.5), -14.0, 14.0), best = 1e5; red = 0.0;
  for (float j = -1.0; j <= 1.0; j += 1.0){
    float i = clamp(i0 + j, -14.0, 14.0), hb; vec3 q = candleCell(p, i, hb);
    float d = sdBox(q, vec3(0.18, hb, 0.18)) - 0.012;
    d = min(d, sdBox(q, vec3(0.022, hb + 0.26*(0.6 + 0.4*h1(i + 40.0)), 0.022)));
    if (d < best){ best = d; red = closeAt(i) < closeAt(i - 1.0) ? 1.0 : 0.0; }
  }
  return best;
}
const float SP = 0.16;
vec3 cellId(vec3 q){ return clamp(floor(q/SP), vec3(-5.0), vec3(4.0)) + 0.5; }
float shares(vec3 p){
  vec3 q = p - vec3(0.0, 0.8, 0.0);
  float bb = sdBox(q, vec3(0.81)); if (bb > 0.2) return bb;
  vec3 id = cellId(q), l = q - id*SP;
  float d = sdBox(l, vec3(SP*0.5 - 0.012)) - 0.006;
  d = max(d, p.y - 1.62*uP[2] - 0.001);
  if (uP[5] > 0.5) d = max(d, -sdBox(q - vec3(4.5, 4.5, 4.5)*SP, vec3(SP*0.5)));
  return d;
}
float sold(vec3 p){ if (uV[0].w <= 0.0) return 1e5; return sdBox(p - uV[0].xyz, vec3(SP*0.5 - 0.012)) - 0.006; }
vec3 tagLocal(vec3 p){ vec3 q = p - vec3(0.0, 3.1, 0.0); q.xy = rot(uP[4])*q.xy; q.xz = rot(0.3*sin(uP[3]*0.8))*q.xz; return q + vec3(0.0, 1.5, 0.0); }
float tag(vec3 p){
  vec3 q = tagLocal(p);
  vec2 a = abs(q.xy) - vec2(0.62, 0.95);
  float cham = (abs(q.x) + (q.y - 0.95)*0.55 - 0.42);
  float d2 = max(max(a.x, a.y), cham);
  d2 = max(d2, 0.09 - length(q.xy - vec2(0.0, 0.72)));
  float d = max(d2, abs(q.z) - 0.012);
  float s = length(q.xz) - 0.006; s = max(s, 0.72 - q.y);
  return min(d, s);
}
vec2 map(vec3 p){
  vec2 r = vec2(p.y, 1.0);
  if (uScene == 0){ float red; float d = candles(p, red); r = opU(r, vec2(d, 2.0 + red)); }
  else if (uScene == 1){ r = opU(r, vec2(shares(p), 4.0)); r = opU(r, vec2(sold(p), 5.0)); }
  else { r = opU(r, vec2(tag(p), 6.0)); }
  return r;
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (id < 1.5){
    m.alb = vec3(0.035, 0.038, 0.05); m.rough = 0.16; m.spec = 1.0;
    if (uScene == 0){ float g = smoothstep(0.012, 0.0, abs(fract(p.x/1.24) - 0.5)*1.24); m.emit = vec3(0.04, 0.05, 0.07)*g; }
  } else if (id < 3.5){
    vec3 c = id < 2.5 ? vec3(0.12, 1.0, 0.5) : vec3(1.0, 0.13, 0.15);
    m.alb = c*0.25; m.rough = 0.12; m.emit = c*(1.1 + 0.5*abs(n.y)); m.spec = 1.0;
  } else if (id < 5.5){
    vec3 q = p - vec3(0.0, 0.8, 0.0), idc = id < 4.5 ? cellId(q) : vec3(4.5);
    float vary = h3(ivec3(idc*2.0 + 40.0));
    vec3 gold = vec3(1.0, 0.73, 0.33)*(0.86 + 0.14*vary);
    float r = length(idc - vec3(4.5))/15.0, w = uP[1]*1.25;
    float done = smoothstep(r - 0.04, r + 0.04, w), front = done*(1.0 - smoothstep(r + 0.05, r + 0.22, w))*step(0.002, uP[1]);
    if (id > 4.5) done = 1.0;
    m.alb = mix(gold, vec3(0.5, 0.42, 0.34), done); m.metal = 0.25; m.rough = mix(0.3, 0.45, done);
    m.emit = vec3(1.0, 0.1, 0.1)*front*1.6*(1.0 - step(0.999, uP[1]));
    if (id > 4.5 || (all(greaterThan(idc, vec3(4.0))))) m.emit += vec3(1.0, 0.65, 0.2)*uP[6];
  } else {
    vec3 q = tagLocal(p);
    m.alb = q.y > 0.72 && length(q.xz) < 0.02 ? vec3(0.8) : vec3(0.86, 0.8, 0.68)*(0.94 + 0.06*fbm3(p*vec3(30.0, 30.0, 4.0), 3));
    m.rough = 0.7; m.spec = 0.4; m.sss = 0.25; m.sssCol = vec3(1.0, 0.85, 0.7);
  }
  return m;
}
`;

const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const RED = '#ff5d6c', GREEN = '#3dffa0', GOLD = RLKIT.accent;
function cam(pos, tgt, fov = 34, aper = 0.012) { return { pos, tgt, fov, aper, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const P = (o = {}, t = 0) => [o.fall ?? 0, o.wave ?? 0, o.build ?? 1, t, o.swing ?? 0, o.hole ?? 0, o.glow ?? 0];
const Sold = (o) => { const v = []; for (let i = 0; i < 16; i++) v[i] = [0, 0, 0, 0]; if (o) v[0] = [o[0], o[1], o[2], 1]; return v; };
const CORNER = [0.72, 1.52, 0.72];

RLKIT.scenes.hook = {
  sfx(sc, S) { S('blip', T('November')); S('riser', T('trillions') - 0.8); S('boom', T('vanished')); S('stamp', T('stock market')); },
  gl(sc, t, lt) {
    const f = E(t, T('vanished') - 0.25, T('vanished') + 1.1), k = lt / Math.max(0.1, sc.T.end - sc.T.at);
    return { id: 0, cam: cam([-1.0 + 6.0 * k, 3.5, 15.5], [2.5 + 3.0 * k, 5.8, 0], 36), P: P({ fall: f }, t) }; },
  ui(ctx, sc, t) {
    title(ctx, t, 0.15, sc.T.end + 0.3, 'NOVEMBER 5, 2026', W / 2, 250, 60, { ls: '6px', weight: 600 });
    title(ctx, t, T('trillions') - 0.1, sc.T.end + 0.3, 'TRILLIONS', W / 2, 365, 138, { col: RED, ls: '4px' });
    title(ctx, t, T('vanished') - 0.05, sc.T.end + 0.3, 'GONE', W / 2, 500, 138, { col: RED, ls: '6px' });
    callout(ctx, t, T('stock market') - 0.2, sc.T.end + 0.3, 'Nasdaq −5.52%', W / 2, 640, null, null, { size: 44, col: '#fff' });
  },
};
RLKIT.scenes.where = {
  sfx(sc, S) { S('blip', T('money') ); S('ding', T('go?') ); },
  gl(sc, t, lt) { return { id: 0, cam: cam([8.2 - 0.25 * lt, 1.6, 14], [6.4, 3.9, 0], 36), P: P({ fall: 1 }, t) }; },
  ui(ctx, sc, t) { title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.3, 'SO WHERE', W / 2, 270, 104, { ls: '4px' });
    title(ctx, t, T('money') - 0.1, sc.T.end + 0.3, 'DID IT GO?', W / 2, 395, 104, { col: GOLD, ls: '4px' }); },
};
RLKIT.scenes.nowhere = {
  sfx(sc, S) { S('whooshDown', T('strange') - 0.2); S('stamp', T('anywhere')); },
  gl(sc, t, lt) { return { id: 0, cam: cam([3.0 + 0.25 * lt, 7.0 - 0.2 * lt, 15], [5.6, 3.6, 0], 36), P: P({ fall: 1 }, t) }; },
  ui(ctx, sc, t) { title(ctx, t, T('strange') - 0.1, T('anywhere') - 0.1, 'THE STRANGE PART', W / 2, 300, 80, { ls: '4px' });
    stamp(ctx, t, T('anywhere'), sc.T.end + 0.3, "NOWHERE", W / 2, 340, { size: 118, col: RED, sub: "it didn't go anywhere" }); },
};
RLKIT.scenes.company = {
  sfx(sc, S) { for (let i = 0; i < 10; i++) S('blip', T('company') + i * 0.13, { gain: -18 }); S('ding', T('thousand')); },
  gl(sc, t, lt) { const b = E(t, sc.T.at + 0.1, T('thousand') + 0.4);
    return { id: 1, cam: cam([3.1 - 0.5 * lt / 3, 2.9, 6.4], [0, 0.72, 0], 34), P: P({ build: b }, t) }; },
  ui(ctx, sc, t) { title(ctx, t, sc.T.at + 0.2, sc.T.end + 0.3, 'ONE COMPANY', W / 2, 270, 76, { ls: '4px' });
    title(ctx, t, T('thousand') - 0.1, sc.T.end + 0.3, '1,000 SHARES', W / 2, 385, 104, { col: GOLD, ls: '3px' }); },
};
RLKIT.scenes.last = {
  sfx(sc, S) { S('blip', T('last person')); S('ding', T('paid')); S('blip', T('So the whole')); S('stamp', T('hundred thousand')); },
  gl(sc, t, lt) { const g = fade(t, T('paid') - 0.2, T('So the whole') - 0.05);
    return { id: 1, cam: cam([2.6 + 0.4 * lt / 4, 2.8, 6.0], [0, 0.8, 0], 34), P: P({ glow: 1.6 * g }, t) }; },
  ui(ctx, sc, t) { const c = project(CORNER);
    callout(ctx, t, T('paid') - 0.2, T('So the whole'), 'last sale', 300, c[1] - 260, c[0], c[1], { size: 52, sub: '$100', maxW: 460 });
    title(ctx, t, T('So the whole') - 0.1, sc.T.end + 0.3, '$100 × 1,000', W / 2, 270, 80, { ls: '2px' });
    title(ctx, t, T('hundred thousand') - 0.1, sc.T.end + 0.3, '= $100,000', W / 2, 385, 112, { col: GOLD, ls: '2px' }); },
};
RLKIT.scenes.seller = {
  sfx(sc, S) { S('whoosh', T('nervous') - 0.1); S('ding', T('ninety')); S('riser', T('every share') - 0.3); S('glitch', T('new price')); },
  gl(sc, t, lt) { const m = E(t, T('nervous'), T('ninety') + 0.3), hop = Math.sin(m * Math.PI) * 0.5;
    const pos = [0.72 + m * 0.75, 1.52 - m * 1.44 + hop, 0.72 + m * 0.2];
    return { id: 1, cam: cam([2.8, 2.6, 6.2], [0.35, 0.8, 0], 34), P: P({ hole: 1, wave: E(t, T('every share') - 0.1, T('new price') + 0.6), glow: 1.2 * (1 - m) }, t), V: Sold(pos) }; },
  ui(ctx, sc, t) { const c = project([1.47, 0.3, 0.92]);
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.3, 'ONE NERVOUS SELLER', W / 2, 270, 76, { ls: '3px', maxW: 1000 });
    if (t > T('ninety') - 0.1) title(ctx, t, T('ninety') - 0.1, sc.T.end + 0.3, '$90', c[0] + 20, c[1] - 90, 76, { col: RED });
    title(ctx, t, T('every share') - 0.1, sc.T.end + 0.3, 'EVERY SHARE: $90', W / 2, 390, 92, { col: RED, ls: '2px', maxW: 1000 }); },
};
RLKIT.scenes.gone = {
  sfx(sc, S) { S('boom', T('disappeared')); S('blip', T('one sale')); },
  gl(sc, t, lt) { return { id: 1, cam: cam([2.6 + 0.3 * lt / 3, 3.8, 6.8], [0.3, 0.7, 0], 34), P: P({ hole: 1, wave: 1 }, t), V: Sold([1.47, 0.08, 0.92]) }; },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.3, '−$10,000', W / 2, 310, 150, { col: RED, ls: '2px' });
    title(ctx, t, T('one sale') - 0.1, sc.T.end + 0.3, 'AFTER ONE SALE', W / 2, 450, 70, { ls: '4px' }); },
};
RLKIT.scenes.hands = {
  sfx(sc, S) { S('ding', T('ninety dollars')); S('stamp', T('changed hands')); },
  gl(sc, t, lt) { const r = 0.34 - 0.03 * lt; return { id: 1, cam: cam([1.5, 0.5, 2.3 + r], [1.5, 0.12, 0.92], 30, 0.004), P: P({ hole: 1, wave: 1 }, t), V: Sold([1.47, 0.08, 0.92]) }; },
  ui(ctx, sc, t) { title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.3, 'REAL MONEY THAT MOVED', W / 2, 270, 66, { ls: '3px', maxW: 1000 });
    title(ctx, t, T('ninety dollars') - 0.1, sc.T.end + 0.3, 'JUST $90', W / 2, 395, 124, { col: GREEN, ls: '3px' }); },
};
RLKIT.scenes.tag = {
  sfx(sc, S) { S('blip', T('rest')); S('ding', T('cash')); S('stamp', T('price tag')); S('riser', T('change') - 0.5); S('stamp', T('second')); },
  gl(sc, t, lt) { return { id: 2, cam: cam([0.5 * Math.sin(lt * 0.3), 1.6, 6.6 + 0.5 * ease.out(clamp(lt / 7))], [0, 1.3, 0], 36, 0.01), P: P({ swing: 0.09 * Math.sin(lt * 1.6) * Math.exp(-lt * 0.1) }, t) }; },
  ui(ctx, sc, t, lt) { const q = project([0, 1.72, 0]);
    const fl = T('change'), s2 = T('second'), steps = ['$100', '$90', '$71', '$130', '$100', '$90'];
    const v = t < fl ? '$100' : t > s2 ? '$90' : steps[Math.floor((t - fl) * 9) % steps.length];
    ctx.save(); ctx.translate(q[0], q[1]); ctx.rotate(-0.09 * Math.sin(lt * 1.6) * Math.exp(-lt * 0.1)); ctx.fillStyle = '#25211b'; font(ctx, 118, 800, 'DM Serif Display'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(v, 0, 0); ctx.restore();
    title(ctx, t, T('Nobody') + 0.1, T('never cash') - 0.1, 'NOBODY TOOK IT', W / 2, 280, 84, { ls: '3px' });
    title(ctx, t, T('never cash') - 0.1, T('price tag') + 0.1, 'NEVER CASH', W / 2, 280, 100, { col: RED, ls: '4px' });
    stamp(ctx, t, T('price tag'), DURATION + 1, 'JUST A PRICE TAG', W / 2, 290, { size: 78, col: GOLD, rot: -0.04 }); },
};
