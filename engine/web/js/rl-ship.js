// Real kit: "How do you arrest a cruise ship?" (MV Odyssey, arrested in Singapore 8 Nov 2026) in the cardboard-diorama
// look (needs kitLibs ["cardkit"]). A white cardboard cruise ship (navy hull, red waterline, stacked decks with painted
// windows, orange lifeboats, funnel, skewer mast) moored with string to bollards on a kraft quay; blue painted
// corrugated "water"; a little white courthouse and teal cardboard towers behind. A paper warrant (red seal) flies from
// the courthouse to the mast; a cut-out guard pops up on the foredeck; a stack of gold coins grows on the quay.
// Ship runs along x (bow +x), quay on -z. uP: 0 ship dx, 1 time (bob), 2 ship dz (pull away), 3 guard pop,
// 4 coins (count), 5 rope tension. uV[0] = warrant (x, y, z, yaw), uV[1].x warrant scale.
'use strict';
RLKIT.accent = '#ffcf5a';
RLKIT.spp = 12;
RLKIT.fonts = ["400 64px 'Caveat Brush'"];
RLKIT.expo = 1.3;
RLKIT.look = { bloom: 0.22, vig: 0.22, grain: 0.02, sat: 1.06 };

const SH = { QZ: -0.45, QY: 0.35, MAST: [1.15, 0.42, 0.0], COURT: [-2.4, 0.35, -1.3], COINS: [0.55, 0.35, -0.95], BARREL: [1.75, 0.35, -1.0], GUARD: [1.38, 0.42, 0.05] };

RLKIT.glsl = `
#define MAXT 40.0
#define STEPS 240
const int NLIGHT = 3;
const float QZ = -0.45, QY = 0.35;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  if (i == 0){ L = normalize(vec3(-0.5, 0.95, 0.35)); col = vec3(4.0, 3.65, 3.1); dist = 40.0; soft = 18.0; }
  else if (i == 1){ L = normalize(vec3(0.55, 0.85, -0.2)); col = vec3(0.5, 0.58, 0.75); dist = 40.0; soft = 24.0; }
  else { L = normalize(vec3(0.6, 0.8, 0.5)); col = vec3(0.5, 0.42, 0.32); dist = 40.0; soft = 24.0; }
}
vec3 ambient(vec3 n){ return vec3(0.2, 0.17, 0.14)*(0.55 + 0.45*n.y); }
vec3 env(vec3 d){
  vec3 c = mix(vec3(0.07, 0.055, 0.04), vec3(0.34, 0.29, 0.23), smoothstep(-0.2, 0.8, d.y));
  if (BOUNCE == 1) c += vec3(2.6, 2.3, 1.9)*smoothstep(0.84, 0.92, dot(d, normalize(vec3(-0.5, 0.95, 0.35))));
  return c;
}
${CARD.glsl}
vec2 rotv(vec2 v, float a){ float c = cos(a), s = sin(a); return vec2(c*v.x - s*v.y, s*v.x + c*v.y); }
float sdCap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba)/dot(ba, ba), 0.0, 1.0); return length(pa - ba*h) - r; }
float rbox(vec3 p, vec3 b, float r){ return sdBox(p, b - r) - r; }

vec3 shipSpace(vec3 p){
  vec3 s = p - vec3(uP[0], 0.0, uP[2]);
  s.y -= 0.012*sin(uP[1]*1.7);
  s.yz = rotv(s.yz, 0.012*sin(uP[1]*1.3));
  return s;
}
float hullHW(float x){ return x < 1.0 ? 0.32 : 0.32*sqrt(max(0.0, (1.65 - x)/0.65)); }
float hull(vec3 s){
  float hw = hullHW(s.x);
  float d2 = max(abs(s.z) - hw, max(-1.5 - s.x, s.x - 1.65))*0.7;
  d2 = max(d2, length(vec2(max(-1.35 - s.x, 0.0), s.z)) - 0.32);     // rounded stern
  return extrude(d2, s.y - 0.21, 0.21);
}
float decks(vec3 s){
  float d = rbox(s - vec3(-0.2, 0.52, 0.0), vec3(1.1, 0.1, 0.285), 0.02);
  d = min(d, rbox(s - vec3(-0.3, 0.71, 0.0), vec3(0.9, 0.09, 0.27), 0.02));
  d = min(d, rbox(s - vec3(-0.35, 0.88, 0.0), vec3(0.65, 0.08, 0.24), 0.02));
  d = min(d, rbox(s - vec3(0.22, 0.99, 0.0), vec3(0.08, 0.05, 0.24), 0.015));   // bridge
  return d;
}
float funnel(vec3 s){ return rbox(s - vec3(-0.65, 1.1, 0.0), vec3(0.13, 0.17, 0.09), 0.05); }
float lifeboats(vec3 s){
  vec3 q = s - vec3(-0.3, 0.74, 0.0); q.z = abs(q.z) - 0.31;
  q.x = q.x - 0.36*clamp(floor(q.x/0.36 + 0.5), -1.0, 1.0);
  return sdCap(q, vec3(-0.12, 0.0, 0.0), vec3(0.12, 0.0, 0.0), 0.045);
}
float mast(vec3 s){ return sdCap(s, vec3(1.15, 0.42, 0.0), vec3(1.15, 1.48, 0.0), 0.016); }
float guard(vec3 s){
  float k = uP[3]; if (k < 0.01) return 1e5;
  vec3 q = s - vec3(1.38, 0.42, 0.05);
  q.xz = rotv(q.xz, -0.95);                         // face the camera side
  vec2 g = vec2(q.x, q.y/k);
  float d2 = length(g - vec2(0.0, 0.255)) - 0.04;
  d2 = min(d2, sdRBox2(g - vec2(0.0, 0.3), vec2(0.045, 0.014), 0.006));           // cap
  d2 = min(d2, sdRBox2(g - vec2(0.0, 0.16), vec2(0.05, 0.065), 0.02));            // body
  d2 = min(d2, sdRBox2(vec2(abs(g.x) - 0.022, g.y - 0.05), vec2(0.016, 0.055), 0.008));
  return extrude(d2*min(k, 1.0), q.z, 0.008);
}
float quay(vec3 p){ return sdBox(p - vec3(0.0, QY*0.5, -2.2), vec3(4.0, QY*0.5, 1.75)); }
float court(vec3 p){
  vec3 q = p - vec3(-2.4, QY, -1.3);
  float d = sdBox(q - vec3(0.0, 0.04, 0.0), vec3(0.42, 0.04, 0.3));
  d = min(d, sdBox(q - vec3(0.0, 0.36, -0.05), vec3(0.36, 0.3, 0.2)));
  vec3 c = q - vec3(0.0, 0.0, 0.2); c.x = abs(c.x); c.x -= 0.1*clamp(floor(c.x/0.1 + 0.5), 0.0, 3.0) ;
  d = min(d, max(length(c.xz) - 0.03, abs(q.y - 0.36) - 0.28));
  vec3 r = q - vec3(0.0, 0.7, 0.0);
  float ped = max(max(r.y*0.85 + abs(r.x)*0.5 - 0.17, -r.y), abs(r.z) - 0.27);
  d = min(d, min(ped, sdBox(r - vec3(0.0, -0.02, 0.0), vec3(0.41, 0.025, 0.28))));
  return d;
}
float towers(vec3 p){
  vec3 q = p - vec3(0.0, QY, -3.1);
  float i = clamp(floor(q.x/0.75 + 0.5), -4.0, 4.0), x = q.x - i*0.75;
  float h = 0.9 + 1.4*h1(i*7.1 + 2.0), w = 0.22 + 0.1*h1(i*3.3);
  float d = sdBox(vec3(x, q.y - h*0.5, q.z + 0.3*h1(i*1.7)), vec3(w, h*0.5, 0.2));
  return max(d, -0.4 - q.y);
}
float bollards(vec3 p){
  vec3 q = p - vec3(0.0, QY, -0.62); q.x = abs(q.x + 0.1) - 1.15;
  return min(sdCyl(q - vec3(0.0, 0.05, 0.0), 0.045, 0.05), sdCyl(q - vec3(0.0, 0.1, 0.0), 0.06, 0.015));
}
float ropes(vec3 p){
  float dx = uP[0], dz = uP[2], t = uP[5];
  float d = 1e5;
  for (int i = 0; i < 2; i++){
    float bx = i == 0 ? -1.25 : 1.05, hx = i == 0 ? -1.05 : 0.85;
    vec3 a = vec3(bx, QY + 0.1, -0.62), b = vec3(hx + dx, 0.42, -0.3 + dz);
    vec3 m = mix(a, b, 0.5) - vec3(0.0, 0.05*(1.0 - t), 0.0);
    d = min(d, min(sdCap(p, a, m, 0.011), sdCap(p, m, b, 0.011)));
  }
  return d;
}
float coins(vec3 p){
  float n = uP[4]; if (n < 0.5) return 1e5;
  vec3 q = p - vec3(0.55, QY, -0.95);
  float h = floor(n)*0.026;
  float d = sdCyl(q - vec3(0.0, h*0.5, 0.0), 0.1, h*0.5);
  vec3 q2 = q - vec3(0.24, 0.0, 0.06); float n2 = max(0.0, floor(n) - 7.0), h2 = n2*0.026;
  if (n2 > 0.5) d = min(d, sdCyl(q2 - vec3(0.0, h2*0.5, 0.0), 0.1, h2*0.5));
  return d - 0.004;
}
float barrel(vec3 p){ return sdRCyl(p - vec3(1.75, QY + 0.16, -1.0), 0.12, 0.16, 0.02); }
vec3 warrantSpace(vec3 p){
  vec3 q = p - uV[0].xyz; q.xz = rotv(q.xz, -uV[0].w); return q/max(uV[1].x, 0.01);
}
float warrant(vec3 p){
  if (uV[1].x < 0.01) return 1e5;
  vec3 q = warrantSpace(p);
  return sdBox(q, vec3(0.11, 0.145, 0.004))*uV[1].x;
}
vec2 map(vec3 p){
  vec2 r = vec2(p.y, 1.0);
  r = opU(r, vec2(p.z + 7.0, 2.0));
  r = opU(r, vec2(quay(p), 3.0));
  r = opU(r, vec2(court(p), 4.0));
  r = opU(r, vec2(towers(p), 5.0));
  r = opU(r, vec2(bollards(p), 6.0));
  r = opU(r, vec2(ropes(p), 7.0));
  r = opU(r, vec2(coins(p), 8.0));
  r = opU(r, vec2(barrel(p), 9.0));
  vec3 s = shipSpace(p);
  float sb = sdBox(s - vec3(0.0, 0.8, 0.0), vec3(1.75, 0.75, 0.4));
  if (sb < 0.1){
    r = opU(r, vec2(hull(s), 10.0));
    r = opU(r, vec2(decks(s), 11.0));
    r = opU(r, vec2(funnel(s), 12.0));
    r = opU(r, vec2(lifeboats(s), 13.0));
    r = opU(r, vec2(mast(s), 14.0));
    r = opU(r, vec2(guard(s), 15.0));
  } else r = opU(r, vec2(sb, 10.0));
  r = opU(r, vec2(warrant(p), 16.0));
  return r;
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (id < 1.5){        // water: blue painted corrugated board with white marker wave squiggles
    float w = sin(p.x*3.0 + sin(p.z*2.0)*1.5 + p.z*9.0);
    float squig = 1.0 - smoothstep(0.02, 0.05, abs(fract(p.z*1.6 + 0.12*sin(p.x*5.0)) - 0.5) - 0.44);
    m.alb = vec3(0.1, 0.3, 0.55)*(0.85 + 0.12*sin(p.z*TAU/0.034) + 0.1*fbm3(p*6.0, 2)) + 0.03*w;
    m.alb = mix(m.alb, vec3(0.8, 0.9, 0.95), squig*0.55*step(0.5, fract(p.x*0.9 + p.z*0.3)));
    m.rough = 0.35; m.spec = 0.6; return m;
  }
  if (id < 2.5) return matBackdrop(p);
  if (id < 3.5){
    if (n.y > 0.55){ m.alb = kraft(p*vec3(0.5, 1.0, 0.5), 2.0)*1.15; m.rough = 0.85; m.spec = 0.25; }
    else { m.alb = fluteEdge(p, p.x + p.z, 0.0, QY); m.rough = 0.88; m.spec = 0.25; }
    return m;
  }
  if (id < 4.5){ m.alb = vec3(0.9, 0.88, 0.82)*(0.88 + 0.15*fbm3(p*14.0, 2)); m.rough = 0.6; m.spec = 0.4; return m; }
  if (id < 5.5){
    m.alb = vec3(0.16, 0.38, 0.42)*(0.85 + 0.2*fbm3(p*5.0, 2));
    vec2 wg = abs(fract(vec2(p.x*9.0, p.y*7.0)) - 0.5);
    m.alb = mix(m.alb, vec3(0.95, 0.85, 0.55), step(wg.x, 0.18)*step(wg.y, 0.2)*step(abs(n.y), 0.5)*0.55);
    m.rough = 0.75; m.spec = 0.3; return m;
  }
  if (id < 6.5){ m.alb = vec3(0.15, 0.15, 0.17); m.rough = 0.5; m.spec = 0.5; return m; }
  if (id < 7.5){ m.alb = vec3(0.86, 0.8, 0.66)*(0.85 + 0.2*sin((p.x + p.z)*180.0)); m.rough = 0.8; m.spec = 0.2; return m; }
  if (id < 8.5){
    float ridge = 1.0 - smoothstep(0.0, 0.004, abs(fract((p.y - QY)/0.026) - 0.5) - 0.44);
    m.alb = vec3(0.95, 0.68, 0.12)*(0.9 + 0.12*fbm3(p*30.0, 2))*(1.0 - 0.3*ridge); m.rough = 0.35; m.spec = 0.8; return m;
  }
  if (id < 9.5){
    m.alb = vec3(0.82, 0.14, 0.1)*(0.9 + 0.12*fbm3(p*20.0, 2));
    float rib = 1.0 - smoothstep(0.006, 0.012, abs(abs(p.y - QY - 0.16) - 0.08));
    m.alb = mix(m.alb, m.alb*0.6, rib); m.rough = 0.55; m.spec = 0.5; return m;
  }
  vec3 s = shipSpace(p);
  float corr = 0.96 + 0.04*sin(s.x*TAU/0.034);
  if (id < 10.5){
    vec3 c = s.y < 0.17 ? vec3(0.08, 0.15, 0.32) : vec3(0.92, 0.91, 0.88);
    c = mix(c, vec3(0.8, 0.12, 0.08), step(abs(s.y - 0.06), 0.03));
    float port = length(vec2(fract(s.x/0.12) - 0.5, (s.y - 0.29)/0.12)*vec2(1.0, 1.0)) ;
    c = mix(c, vec3(0.08, 0.14, 0.24), (1.0 - smoothstep(0.17, 0.22, port))*step(abs(n.y), 0.5));
    if (n.y > 0.6) c = kraft(s*2.0, 4.0)*1.3;
    m.alb = c*corr*(0.92 + 0.1*fbm3(s*12.0, 2)); m.rough = 0.55; m.spec = 0.45; return m;
  }
  if (id < 11.5){
    vec3 c = vec3(0.93, 0.92, 0.89);
    float row = fract((s.y - 0.42)/0.18 + 0.5);
    float win = step(abs(row - 0.5), 0.18)*step(fract(s.x/0.09), 0.62)*step(abs(n.y), 0.5);
    c = mix(c, vec3(0.1, 0.22, 0.38), win);
    if (n.y > 0.6) c = vec3(0.7, 0.85, 0.88);
    m.alb = c*corr*(0.92 + 0.1*fbm3(s*12.0, 2)); m.rough = 0.5; m.spec = 0.45; return m;
  }
  if (id < 12.5){ m.alb = s.y > 1.18 ? vec3(0.08, 0.08, 0.1) : (s.y > 1.08 ? vec3(0.82, 0.14, 0.1) : vec3(0.12, 0.3, 0.6)); m.rough = 0.5; m.spec = 0.45; return m; }
  if (id < 13.5){ m.alb = vec3(0.98, 0.5, 0.1); m.rough = 0.5; m.spec = 0.45; return m; }
  if (id < 14.5){ m.alb = vec3(0.8, 0.64, 0.42)*(0.85 + 0.2*fbm3(s*vec3(60.0, 6.0, 60.0), 2)); m.rough = 0.5; m.spec = 0.4; return m; }
  if (id < 15.5){
    vec3 q = s - vec3(1.38, 0.42, 0.05); q.xz = rotv(q.xz, -0.95); float y = q.y/max(uP[3], 0.01);
    m.alb = y > 0.21 && y < 0.29 ? vec3(0.85, 0.62, 0.45) : vec3(0.1, 0.13, 0.25);
    if (y > 0.115 && y < 0.2 && abs(q.x) < 0.012) m.alb = vec3(0.9, 0.75, 0.2);
    if (abs(q.z) < 0.0075 && abs(n.y) < 0.9 && abs(dot(n.xz, rotv(vec2(1.0, 0.0), 0.95))) < 0.5) m.alb = fluteEdge(vec3(q.x, q.z*6.0 + 0.5, q.y), q.y, 0.47, 0.06);
    m.rough = 0.6; m.spec = 0.35; return m;
  }
  vec3 q = warrantSpace(p);
  m.alb = vec3(0.95, 0.93, 0.86);
  float line = step(abs(fract((q.y + 0.1)/0.03) - 0.5), 0.12)*step(abs(q.x), 0.08)*step(q.y, 0.1)*step(-0.07, q.y);
  m.alb = mix(m.alb, vec3(0.25, 0.25, 0.28), line*0.7);
  m.alb = mix(m.alb, vec3(0.05, 0.05, 0.08), step(abs(q.y - 0.115), 0.012)*step(abs(q.x), 0.07));
  m.alb = mix(m.alb, vec3(0.75, 0.08, 0.06), 1.0 - smoothstep(0.022, 0.026, length(q.xy - vec2(0.05, -0.105))));
  m.rough = 0.7; m.spec = 0.3;
  return m;
}
`;

const T = (s) => cue(s);
const sc_ = (type) => RL.scenes.find((s) => s.type === type);
// ---------------------------------------------------------------- state over the whole film
function warrantAt(t) {
  const w = sc_('warrant'); if (!w) return { pos: [0, 0, 0], yaw: 0, s: 0 };
  const t0 = T('signs a warrant') - 0.1, t1 = T('serves it') + 0.1;
  const A = [-2.4, 1.35, -1.05], B = [1.2, 1.12, 0.03];
  const k = e2(t, t0, t1), s = clamp(inv(t0 - 0.3, t0, t)) * 1;
  if (t < t0 - 0.3) return { pos: A, yaw: 0, s: 0 };
  const pos = v3.lerp(A, B, k); pos[1] += Math.sin(k * Math.PI) * 0.6;
  return { pos, yaw: lerp(0, 0.95, k) + 0.4 * Math.sin(k * Math.PI * 2), s: lerp(1.6, 1.0, k) * s };
}
function stateAt(t) {
  const st = { dx: 0, dz: 0, guard: 0, coins: 0, tension: 0 };
  const w = sc_('warrant'), sk = sc_('stuck'), b = sc_('bail'), a = sc_('auction');
  if (w) st.guard = clamp(inv(T('a guard') - 0.05, T('a guard') + 0.3, t));
  if (b) st.coins = Math.min(12, Math.max(0, (t - T('put up') + 0.1) * 9));
  if (a && t > a.T.at + 0.2) st.coins = Math.max(0, st.coins - (t - a.T.at - 0.2) * 20);
  if (sk) {   // ship strains against the ropes twice, then settles back
    const k = t - (sk.T.at + 0.3);
    if (k > 0) {
      const pull = Math.max(0, Math.sin(Math.min(k, 2.6) * 2.4)) * Math.exp(-Math.max(0, k - 1.8) * 3);
      st.dz = 0.07 * pull; st.dx = 0.04 * pull; st.tension = pull;
    }
  }
  return st;
}
function P(t) {
  const s = stateAt(t);
  return [s.dx, t, s.dz, s.guard, s.coins, s.tension];
}
function V(t) { const w = warrantAt(t); return [[...w.pos, w.yaw], [w.s, 0, 0, 0]]; }
const G = (t) => ({ P: P(t), V: V(t) });
const shipC = [0.0, 0.62, 0.0];

// ---------------------------------------------------------------- scenes
RLKIT.scenes.hook = {
  sfx(sc, S) { S('horn', 0.2); S('stamp', T('arrest') + 0.05); },
  gl(sc, t, lt) {
    const k = e2(lt, 0, sc.T.end - sc.T.at);
    return { cam: orbitCam([0.2, 0.55, -0.2], lerp(8.6, 7.2, k), lerp(26, 20, k), lerp(70, 58, k), 32, 0.05), ...G(t) };
  },
  ui(ctx, sc, t) {
    tag(ctx, t, 0.15, sc.T.end + 0.2, ['How do you', 'ARREST a ship?'], W / 2, 270, 100, { rot: -0.03 });
  },
  review: (sc) => [0.4, sc.T.end - 0.2],
};

RLKIT.scenes.court = {
  sfx(sc, S) { S('whoosh', sc.T.at + 0.05); S('gavel', T('exactly that') + 0.05); },
  gl(sc, t, lt) {
    const k = e2(lt, 0, sc.T.end - sc.T.at);
    return { cam: orbitCam([lerp(-1.6, -0.9, k), 0.6, -0.9], lerp(5.4, 6.2, k), lerp(24, 22, k), lerp(28, 40, k), 32, 0.04), ...G(t) };
  },
  ui(ctx, sc, t) {
    tag(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, ['SINGAPORE'], W / 2, 260, 100, { rot: -0.03, sub: '8 November 2026' , subSize: 0.55 });
    const c = project([SH.COURT[0], SH.COURT[1] + 0.9, SH.COURT[2]]);
    tag(ctx, t, sc.T.at + 0.5, sc.T.end + 0.2, ['the court'], 300, 1330, 72, { rot: 0.05 });
    marker(ctx, t, sc.T.at + 0.6, sc.T.end + 0.2, 320, 1260, c[0], c[1] + 160, -0.2, { w: 8 });
  },
};

RLKIT.scenes.owed = {
  sfx(sc, S) { S('coins', T('owed') + 0.05); S('ding', T('for fuel') + 0.05); },
  gl(sc, t, lt) {
    const k = e2(lt, 0, sc.T.end - sc.T.at);
    return { cam: orbitCam([1.45, 0.5, -0.65], lerp(4.6, 4.1, k), lerp(26, 30, k), lerp(26, 16, k), 32, 0.03), ...G(t) };
  },
  ui(ctx, sc, t) {
    tag(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, ['the owner', 'OWED MONEY'], W / 2, 260, 92, { rot: 0.03 });
    const b = project([SH.BARREL[0], SH.BARREL[1] + 0.34, SH.BARREL[2]]);
    tag(ctx, t, T('for fuel') - 0.1, sc.T.end + 0.2, ['unpaid', 'fuel bill?'], 300, 1300, 74, { rot: -0.05, sub: 'reportedly', subSize: 0.6 });
    marker(ctx, t, T('for fuel'), sc.T.end + 0.2, 330, 1200, b[0] - 10, b[1] + 30, -0.25);
  },
};

RLKIT.scenes.sue = {
  sfx(sc, S) { S('whoosh', sc.T.at + 0.05); S('blip', T('weird part') + 0.05); S('coins', T('owes you') + 0.05); S('riser', T('ship itself') - 0.5); S('stamp', T('ship itself') + 0.1); },
  gl(sc, t, lt) {
    const k = e2(lt, 0, sc.T.end - sc.T.at);
    return { cam: orbitCam([0.1, 0.65, 0.0], lerp(6.6, 5.4, k), lerp(18, 24, k), lerp(78, 66, k), 32, 0.04), ...G(t) };
  },
  ui(ctx, sc, t) {
    tag(ctx, t, sc.T.at + 0.1, T('ship itself') - 0.15, ["here's the", 'weird part...'], W / 2, 260, 84, { rot: -0.03 });
    tag(ctx, t, T('ship itself') - 0.1, sc.T.end + 0.2, ['you sue', 'THE SHIP'], W / 2, 260, 104, { rot: 0.03 });
    const s = project([0.3, 1.0, 0.0]);
    marker(ctx, t, T('ship itself'), sc.T.end + 0.2, W / 2 + 120, 420, s[0] + 40, s[1] - 40, -0.25, { w: 9 });
    tag(ctx, t, T('ship itself') + 0.4, sc.T.end + 0.2, ['not the owner,', 'the boat!'], 760, 1330, 62, { rot: 0.05, tape: false });
  },
};

RLKIT.scenes.warrant = {
  sfx(sc, S) { S('paper', T('signs a warrant') - 0.05); S('whoosh', T('signs a warrant') + 0.2); S('blip', T('An officer') + 0.05); S('tug', T('climbs aboard') + 0.05); S('thud', T('serves it') + 0.1); S('blip', T('a guard') + 0.05); S('ding', T('on deck') + 0.05); },
  gl(sc, t, lt) {
    const w = warrantAt(t), k = e2(t, T('signs a warrant'), T('serves it') + 0.2), kg = e2(t, T('a guard') - 0.3, T('a guard') + 0.4);
    const tgt = v3.lerp(v3.lerp([-1.4, 0.9, -0.7], [1.1, 0.95, 0.0], k), [1.3, 0.62, 0.05], kg);
    return { cam: orbitCam(tgt, lerp(lerp(5.6, 2.6, k), 2.2, kg), lerp(16, 14, k), lerp(40, 60, k), 32, 0.02), ...G(t) };
  },
  ui(ctx, sc, t) {
    const w = warrantAt(t), p = project(w.pos);
    tag(ctx, t, T('signs a warrant') - 0.05, T('a guard') - 0.1, ['WARRANT', 'OF ARREST'], W / 2, 270, 90, { rot: -0.03 });
    if (w.s > 0.2) marker(ctx, t, T('serves it') - 0.1, T('a guard') - 0.1, W / 2 - 120, 400, p[0] - 30, p[1] - 70, 0.25, { w: 8 });
    const g = project([SH.GUARD[0], SH.GUARD[1] + 0.3, SH.GUARD[2]]);
    tag(ctx, t, T('a guard') - 0.05, sc.T.end + 0.2, ['GUARD', 'on deck'], 300, 300, 88, { rot: 0.04 });
    marker(ctx, t, T('a guard') + 0.1, sc.T.end + 0.2, 340, 420, g[0] - 20, g[1] - 20, -0.2, { w: 8 });
  },
  review: (sc) => [T('signs a warrant') + 0.5, T('serves it') + 0.4, T('on deck') + 0.1],
};

RLKIT.scenes.stuck = {
  sfx(sc, S) { S('horn', sc.T.at + 0.1); S('tug', sc.T.at + 0.35); S('tug', sc.T.at + 1.25); S('stamp', T('Not one') + 0.05); },
  gl(sc, t, lt) {
    const k = e2(lt, 0, sc.T.end - sc.T.at);
    return { cam: orbitCam([0.0, 0.5, -0.25], lerp(6.4, 6.0, k), lerp(30, 34, k), lerp(64, 58, k), 32, 0.04), ...G(t) };
  },
  ui(ctx, sc, t) {
    marker(ctx, t, sc.T.at + 0.2, sc.T.end + 0.2, W / 2 - 200, 1080, W / 2 + 180, 1200, 0.0, { w: 12 });
    crossMark(ctx, t, T('Not one') + 0.0, sc.T.end + 0.2, W / 2, 1140, 220);
    tag(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, ["can't leave"], W / 2, 270, 104, { rot: -0.03 });
    tag(ctx, t, T('Not one') - 0.05, sc.T.end + 0.2, ['not one meter'], W / 2, 430, 76, { rot: 0.04, tape: false });
  },
};

RLKIT.scenes.bail = {
  sfx(sc, S) { S('coins', T('put up') + 0.1); S('coins', T('put up') + 0.7); S('ding', T('the debt') + 0.05); },
  gl(sc, t, lt) {
    const k = e2(lt, 0, sc.T.end - sc.T.at);
    return { cam: orbitCam([0.55, 0.5, -0.9], lerp(3.4, 2.9, k), lerp(26, 30, k), lerp(-150, -140, k), 32, 0.025), ...G(t) };
  },
  ui(ctx, sc, t) {
    tag(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, ['to set it free...'], W / 2, 260, 86, { rot: -0.03 });
    const c = project([SH.COINS[0], SH.COINS[1] + 0.32, SH.COINS[2]]);
    tag(ctx, t, T('put up') - 0.05, sc.T.end + 0.2, ['money up front', '= the debt'], W / 2, 1330, 76, { rot: 0.03 });
    marker(ctx, t, T('put up') + 0.1, sc.T.end + 0.2, W / 2 - 80, 1240, c[0], c[1] + 20, 0.2);
  },
};

RLKIT.scenes.auction = {
  sfx(sc, S) { S('whoosh', sc.T.at + 0.05); S('gavel', T('at auction') + 0.05); S('gavel', T('at auction') + 0.35); },
  gl(sc, t, lt) {
    const k = e2(lt, 0, sc.T.end - sc.T.at);
    return { cam: orbitCam([0.1, 0.65, 0.0], lerp(5.8, 6.8, k), lerp(20, 16, k), lerp(56, 72, k), 32, 0.04), ...G(t) };
  },
  ui(ctx, sc, t) {
    tag(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, ['nobody pays?'], W / 2, 260, 92, { rot: 0.03 });
    stamp(ctx, t, T('at auction') + 0.05, sc.T.end + 0.2, 'SOLD', W / 2, 600, { size: 130, col: '#b3261e', rot: -0.08, sub: 'at auction' });
  },
};

RLKIT.scenes.end = {
  sfx(sc, S) { S('paper', T('piece of paper') + 0.05); S('ding', T('piece of paper') + 0.2); },
  gl(sc, t, lt) {
    const k = e2(lt, 0, 3.0);
    return { cam: orbitCam(v3.lerp([1.15, 1.1, 0.03], [0.2, 0.6, -0.1], k), lerp(1.6, 7.6, k), lerp(14, 22, k), lerp(56, 64, k), 32, lerp(0.01, 0.05, k)), ...G(t) };
  },
  ui(ctx, sc, t) {
    tag(ctx, t, sc.T.at + 0.2, DURATION + 1, ['a giant floating hotel'], W / 2, 260, 80, { rot: -0.03 });
    tag(ctx, t, T('piece of paper') - 0.1, DURATION + 1, ['stopped by', 'a piece of paper'], W / 2, 420, 80, { rot: 0.03, col: '#7a2a12' });
  },
  review: (sc) => [sc.T.at + 0.3, sc.T.at + 2.5, DURATION - 0.3],
};
