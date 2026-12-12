// Real kit: "What makes something a dwarf planet?" (2026 ED138, Rubin Observatory candidate announced late Oct 2026) in
// the cardboard-diorama look (needs kitLibs ["cardkit"]). A navy cardboard "space" board with white-marker orbits and
// star dots, a papier-mache Sun with a cut-out flame ring, painted planets, a Kuiper belt of lumpy icy bits with Pluto
// in it, and the new object further out. Side stage on the mat (x ~ 6): a small lumpy rock next to a bigger body that
// squeezes round. Lineup on the mat (z ~ -2.4): Ceres, Pluto, Haumea, Makemake, Eris and the new candidate.
// uP: 0 time, 1 new-object orbit angle, 2 squeeze (0 lumpy .. 1 round), 3 big-body size, 4 planet-lane highlight,
//     5 belt highlight, 6 new-object scale, 7 lineup reveal (0..6).
'use strict';
RLKIT.accent = '#ffcf5a';
RLKIT.spp = 12;
RLKIT.fonts = ["400 64px 'Caveat Brush'"];
RLKIT.expo = 1.3;
RLKIT.look = { bloom: 0.26, vig: 0.22, grain: 0.02, sat: 1.06 };

const DW = { RN: 1.5, RB: 2.1, RX: 2.65, STAGE: [0.0, 0, 4.3], LX: -1.4, LZ: 4.3, LS: 0.56 };
const LINE = [['Ceres', 0.1], ['Pluto', 0.25], ['Haumea', 0.2], ['Makemake', 0.15], ['Eris', 0.245], ['new one?', 0.17]];

RLKIT.glsl = `
#define MAXT 40.0
#define STEPS 240
const int NLIGHT = 3;
const float BH = 0.02, RN = 1.5, RB = 2.1, RX = 2.65;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  if (i == 0){ L = normalize(vec3(-0.5, 0.95, 0.35)); col = vec3(4.0, 3.65, 3.1); dist = 40.0; soft = 18.0; }
  else if (i == 1){ L = normalize(vec3(0.55, 0.85, -0.2)); col = vec3(0.5, 0.58, 0.75); dist = 40.0; soft = 24.0; }
  else { vec3 d = vec3(0.0, 0.32, 0.03) - p; dist = length(d); L = d/max(dist, 1e-4); col = vec3(1.0, 0.7, 0.3)*0.8/(0.3 + dist*dist); soft = 6.0; dist -= 0.3; }
}
vec3 ambient(vec3 n){ return vec3(0.2, 0.17, 0.14)*(0.55 + 0.45*n.y); }
vec3 env(vec3 d){
  vec3 c = mix(vec3(0.07, 0.055, 0.04), vec3(0.34, 0.29, 0.23), smoothstep(-0.2, 0.8, d.y));
  if (BOUNCE == 1) c += vec3(2.6, 2.3, 1.9)*smoothstep(0.84, 0.92, dot(d, normalize(vec3(-0.5, 0.95, 0.35))));
  return c;
}
${CARD.glsl}
vec2 polar(float r, float a){ return r*vec2(cos(a), sin(a)); }
float lumpy(vec3 p, vec3 c, float r, float amt, float seed){
  vec3 q = p - c; float d = length(q);
  if (d > r*1.6) return d - r*1.4;
  float n = fbm3(q/r*1.3 + seed, 3) - 0.5;
  return (d - r*(1.0 + amt*n*2.0))*0.6;
}
float board(vec3 p){ return sdBox(p - vec3(0.0, BH*0.5, 1.2), vec3(3.3, BH*0.5, 4.2)) - 0.002; }
float sun(vec3 p){ return length(p - vec3(0.0, 0.32, 0.03)) - 0.3; }
float sunfire(vec3 p){
  float r = length(p.xz), a = atan(p.z, p.x);
  float d2 = (r - 0.44 - 0.07*abs(sin(a*8.0 + uP[0]*0.4)))*0.7;
  d2 = max(d2, -(r - 0.25));
  return extrude(d2, p.y - BH - 0.012, 0.012);
}
vec3 planetPos(int i){
  float t = uP[0];
  if (i == 0) return vec3(polar(0.72, 0.4 + 0.5*t), 0.06).xzy;
  if (i == 1) return vec3(polar(1.05, 2.3 + 0.3*t), 0.07).xzy;
  return vec3(polar(RN, 0.75 + 0.12*t), 0.12).xzy;
}
float planets(vec3 p, out float pid){
  float d = 1e5; pid = 0.0;
  for (int i = 0; i < 3; i++){
    vec3 c = planetPos(i); c = vec3(c.x, BH + c.z, c.y);
    float r = i == 2 ? 0.12 : (i == 0 ? 0.05 : 0.065);
    float s = length(p - vec3(c.x, BH + r, c.z)) - r;
    if (s < d){ d = s; pid = float(i); }
  }
  return d;
}
float belt(vec3 p){
  float rr = length(p.xz);
  if (abs(rr - RB) > 0.32 || p.y > 0.15) return max(abs(rr - RB) - 0.28, p.y - 0.12);
  float n = 80.0, a = atan(p.z, p.x) - uP[0]*0.04, cell = floor(a/(TAU/n) + 0.5);
  float ac = cell*TAU/n + 0.02*(h1(cell + 3.0) - 0.5);
  float rc = RB + 0.2*(h1(cell)*2.0 - 1.0), lr = 0.022 + 0.02*h1(cell + 7.0);
  vec2 c = polar(rc, ac + uP[0]*0.04);
  return lumpy(p, vec3(c.x, BH + lr, c.y), lr, 0.35, cell);
}
vec3 plutoPos(){ vec2 c = polar(RB, 1.25 - 0.04*uP[0]); return vec3(c.x, BH + 0.07, c.y); }
vec3 newPos(){ vec2 c = polar(RX, uP[1]); return vec3(c.x, BH + 0.06, c.y); }
// side stage: a small lumpy rock and a big body that squeezes round
float stage(vec3 p){
  vec3 o = vec3(0.0, 0.0, 4.3);
  if (uP[7] > 0.01) return 1e5;
  if (length(p.xz - o.xz) > 1.4) return length(p.xz - o.xz) - 1.2;
  float R = mix(0.22, 0.45, uP[3]);
  float d = lumpy(p, o + vec3(-0.75, 0.13, 0.15), 0.13, 0.4, 3.0);
  d = min(d, lumpy(p, o + vec3(0.25, R, 0.0), R, mix(0.32, 0.015, uP[2]), 9.0));
  return d;
}
float lineup(vec3 p, out float li){
  li = 0.0;
  if (p.z < 3.6) return 3.6 - p.z + 0.05;
  float d = 1e5;
  for (int i = 0; i < 6; i++){
    if (float(i) > uP[7] - 0.5) break;
    float r = i == 0 ? 0.1 : (i == 1 ? 0.25 : (i == 2 ? 0.2 : (i == 3 ? 0.15 : (i == 4 ? 0.245 : 0.17))));
    float pop = clamp(uP[7] - float(i), 0.0, 1.0);
    r *= pop;
    vec3 c = vec3(-1.4 + float(i)*0.56, r, 4.3);
    float s = i == 2 ? (length((p - vec3(c.x, 0.13*pop, c.z))/vec3(1.0, 0.65, 0.6)) - r)*0.6 : length(p - c) - r;
    if (i == 5) s = lumpy(p, c, max(r, 0.001), 0.04, 17.0);
    if (s < d){ d = s; li = float(i); }
  }
  return d;
}
vec2 map(vec3 p){
  vec2 r = vec2(p.y, 1.0);
  r = opU(r, vec2(p.z + 7.0, 2.0));
  if (p.z < 3.4){
    r = opU(r, vec2(board(p), 3.0));
    r = opU(r, vec2(sun(p), 4.0));
    r = opU(r, vec2(sunfire(p), 5.0));
    float pid; r = opU(r, vec2(planets(p, pid), 6.0 + pid*0.25));
    r = opU(r, vec2(belt(p), 7.0));
    r = opU(r, vec2(length(p - plutoPos()) - 0.07, 8.0));
    if (uP[6] > 0.01) r = opU(r, vec2(lumpy(p, newPos(), 0.06*uP[6], 0.05, 21.0), 9.0));
  } else {
    r = opU(r, vec2(board(p), 3.0));
    vec3 pb = p - vec3(0.0, BH, 0.0);
    r = opU(r, vec2(stage(pb), 10.0));
    float li; r = opU(r, vec2(lineup(pb, li), 11.0 + li*0.1));
  }
  return r;
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (id < 1.5) return matCutting(p);
  if (id < 2.5){ if (BOUNCE == 1){ m.alb = vec3(0.4, 0.27, 0.15); m.rough = 0.9; return m; } return matBackdrop(p); }
  if (id < 3.5){
    if (n.y < 0.55){ m.alb = fluteEdge(p, p.x + p.z, 0.0, BH); m.rough = 0.88; return m; }
    vec3 c = vec3(0.05, 0.07, 0.17)*(0.85 + 0.25*fbm3(p*4.0, 3));
    vec2 g = floor(p.xz/0.09); vec2 f = fract(p.xz/0.09) - 0.5;
    float star = step(h2(ivec2(g) + ivec2(40, 40)), 0.1)*(1.0 - smoothstep(0.08, 0.14, length(f)));
    c = mix(c, vec3(0.95), star*0.8);
    float rr = length(p.xz);
    float orb = 0.0;
    orb = max(orb, 1.0 - smoothstep(0.004, 0.008, abs(rr - 0.72)));
    orb = max(orb, 1.0 - smoothstep(0.004, 0.008, abs(rr - 1.05)));
    float lane = 1.0 - smoothstep(0.004 + 0.03*uP[4], 0.008 + 0.03*uP[4], abs(rr - RN));
    float xo = (1.0 - smoothstep(0.004, 0.008, abs(rr - RX)))*step(0.5, fract(atan(p.z, p.x)*20.0/TAU));
    c = mix(c, vec3(0.9, 0.92, 0.95), max(orb, xo)*0.75);
    c = mix(c, mix(vec3(0.9, 0.92, 0.95), vec3(1.0, 0.82, 0.3), uP[4]), lane*0.85);
    c = mix(c, vec3(0.35, 0.45, 0.7), (1.0 - smoothstep(0.26, 0.3, abs(rr - RB)))*0.18*(1.0 + 2.0*uP[5]));
    m.alb = c; m.rough = 0.8; m.spec = 0.3; return m;
  }
  if (id < 4.5){ m.alb = vec3(1.0, 0.78, 0.2)*(0.88 + 0.2*fbm3(p*10.0, 3)); m.emit = vec3(1.0, 0.65, 0.15)*0.9; m.rough = 0.7; return m; }
  if (id < 5.5){ m.alb = vec3(0.98, 0.45, 0.1)*(0.9 + 0.15*fbm3(p*12.0, 2)); m.emit = vec3(0.6, 0.2, 0.02)*0.5; m.rough = 0.8; return m; }
  if (id < 7.0){
    float k = (id - 6.0)*4.0;
    vec3 c = k < 0.5 ? vec3(0.8, 0.35, 0.2) : (k < 1.5 ? vec3(0.25, 0.55, 0.75) : vec3(0.25, 0.42, 0.9));
    c *= 0.85 + 0.25*fbm3(p*vec3(14.0, 40.0, 14.0), 3);
    m.alb = c; m.rough = 0.6; m.spec = 0.45; return m;
  }
  if (id < 7.5){ m.alb = mix(vec3(0.7, 0.75, 0.82), vec3(0.85, 0.9, 1.0), uP[5])*(0.8 + 0.3*fbm3(p*30.0, 2)); m.rough = 0.7; m.spec = 0.5; return m; }
  if (id < 8.5){ m.alb = vec3(0.86, 0.74, 0.58)*(0.85 + 0.25*fbm3(p*30.0, 3)); m.rough = 0.7; m.spec = 0.35; return m; }
  if (id < 9.5){ m.alb = vec3(0.75, 0.74, 0.76)*(0.85 + 0.25*fbm3(p*30.0, 3)); m.emit = vec3(0.3, 0.25, 0.1)*0.15; m.rough = 0.7; m.spec = 0.35; return m; }
  if (id < 10.5){ m.alb = vec3(0.55, 0.52, 0.5)*(0.75 + 0.4*fbm3(p*18.0, 3)); m.rough = 0.9; m.spec = 0.12; return m; }
  if (id > 12.0){
    if (n.y > 0.55){ m.alb = kraft(p*vec3(0.6, 1.0, 0.6), 5.0)*1.25; m.rough = 0.9; m.spec = 0.2; }
    else { m.alb = fluteEdge(p, p.x + p.z, 0.0, 0.03); m.rough = 0.9; }
    return m;
  }
  float li = floor((id - 11.0)*10.0 + 0.5);
  vec3 c = li < 0.5 ? vec3(0.5, 0.48, 0.45) : li < 1.5 ? vec3(0.86, 0.74, 0.58) : li < 2.5 ? vec3(0.9, 0.9, 0.92) : li < 3.5 ? vec3(0.75, 0.5, 0.38) : li < 4.5 ? vec3(0.88, 0.88, 0.86) : vec3(0.72, 0.72, 0.75);
  m.alb = c*(0.85 + 0.25*fbm3(p*vec3(7.0, 9.0, 7.0) + li*5.0, 3)); m.rough = 0.85; m.spec = 0.15;
  return m;
}
`;

const T = (s) => cue(s);
const scn = (type) => RL.scenes.find((s) => s.type === type);
function stateAt(t) {
  const o = { ang: 1.05, squeeze: 0, size: 0, lane: 0, belt: 0, nw: 1, line: 0 };
  const orb = scn('orbit'), rd = scn('round'), ln = scn('lane'), six = scn('six');
  if (orb) o.ang = 1.05 + 1.6 * e2(t, orb.T.at + 0.1, orb.T.end + 0.4);
  if (orb && t > orb.T.end + 0.4) o.ang = 2.65 + 0.05 * (t - orb.T.end - 0.4);
  if (rd) { o.size = e2(t, T('Big ones') - 0.2, T('Big ones') + 0.5); o.squeeze = e2(t, T('squeezed') - 0.1, T('squeezed') + 0.9); }
  if (ln) { o.lane = e2(t, T('sweep their') - 0.2, T('sweep their') + 0.4) * (1 - e2(t, T('Dwarf planets') - 0.2, T('Dwarf planets') + 0.3)); o.belt = e2(t, T('icy junk') - 0.6, T('icy junk')); }
  if (six) o.line = clamp((t - six.T.at - 0.1) * 6, 0, 5) + (t > T('number six') - 0.1 ? 1 : 0) * clamp((t - T('number six') + 0.1) * 4, 0, 1);
  if (scn('hook')) o.nw = clamp(inv(0.4, 1.0, t)) * 1;
  return o;
}
function G(t) { const o = stateAt(t); return { P: [t, o.ang, o.squeeze, o.size, o.lane, o.belt, o.nw, o.line] }; }
const pol = (r, a, y = 0.08) => [r * Math.cos(a), y, r * Math.sin(a)];

// ---------------------------------------------------------------- scenes
RLKIT.scenes.hook = {
  sfx(sc, S) { S('pop', 0.6); S('ding', T('dwarf planet') + 0.1); },
  gl(sc, t, lt) {
    const k = e2(lt, 0, sc.T.end - sc.T.at);
    return { cam: orbitCam([0.4, 0.1, 1.2], lerp(9.4, 8.4, k), lerp(52, 56, k), lerp(-12, 0, k), 32, 0.04), ...G(t) };
  },
  ui(ctx, sc, t) {
    tag(ctx, t, 0.15, sc.T.end + 0.2, ['a NEW', 'dwarf planet?'], W / 2, 270, 100, { rot: -0.03 });
    const n = project(pol(DW.RX, stateAt(t).ang, 0.1));
    tag(ctx, t, 0.9, sc.T.end + 0.2, ['2026 ED138'], 700, 1330, 68, { rot: 0.05, sub: 'Rubin Observatory, Oct 2026', subSize: 0.42 });
    marker(ctx, t, 1.0, sc.T.end + 0.2, 760, 1250, n[0] + 20, n[1] + 30, 0.25, { w: 8 });
  },
  review: (sc) => [0.5, sc.T.end - 0.2],
};

RLKIT.scenes.rules = {
  sfx(sc, S) { S('whoosh', sc.T.at + 0.05); S('stamp', T('three rules') + 0.1); },
  gl(sc, t, lt) {
    const k = e2(lt, 0, sc.T.end - sc.T.at);
    return { cam: orbitCam([0.0, 0.1, 0.4], lerp(8.0, 9.0, k), lerp(62, 68, k), lerp(8, -4, k), 32, 0.04), ...G(t) };
  },
  ui(ctx, sc, t) {
    tag(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, ['what makes a', 'DWARF PLANET?'], W / 2, 270, 90, { rot: 0.03 });
    ['1', '2', '3'].forEach((s, i) => tag(ctx, t, T('three rules') + i * 0.15, sc.T.end + 0.2, [s], 300 + i * 240, 1320, 110, { rot: [-0.06, 0.03, 0.07][i] }));
  },
};

RLKIT.scenes.orbit = {
  sfx(sc, S) { S('whoosh', sc.T.at + 0.1); S('ding', T('the Sun') + 0.05); },
  gl(sc, t, lt) {
    const k = e2(lt, 0, sc.T.end - sc.T.at);
    return { cam: orbitCam([0.0, 0.1, 0.6], lerp(9.6, 10.2, k), lerp(66, 70, k), lerp(-6, 2, k), 32, 0.04), ...G(t) };
  },
  ui(ctx, sc, t) {
    tag(ctx, t, sc.T.at + 0.05, sc.T.end + 0.2, ['1', 'goes around the Sun'], W / 2, 270, 84, { rot: -0.03 });
    const a0 = 1.05, a = stateAt(t).ang;
    if (a - a0 > 0.15) markerPath(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, Array.from({ length: 16 }, (_, i) => pol(DW.RX + 0.18, lerp(a0, a, i / 15), 0.03)), { col: '#ffcf5a', w: 9, head: true, dur: 0.1 });
  },
};

RLKIT.scenes.round = {
  sfx(sc, S) { S('whoosh', sc.T.at + 0.05); S('blip', T('own gravity') + 0.05); S('pop', T('into a ball') + 0.05); S('whoosh', T('Small rocks') - 0.1); S('thud', T('stay lumpy') - 0.05); S('riser', T('Big ones') - 0.3); S('squish', T('squeezed') + 0.1); S('ding', T('squeezed round') + 0.5); },
  gl(sc, t, lt) {
    const k = e2(lt, 0, sc.T.end - sc.T.at);
    return { cam: orbitCam([-0.2, 0.3, 4.35], lerp(6.4, 6.0, k), lerp(30, 34, k), lerp(-4, 4, k), 32, 0.02), ...G(t) };
  },
  ui(ctx, sc, t) {
    tag(ctx, t, sc.T.at + 0.05, sc.T.end + 0.2, ['2', 'its own gravity', 'pulls it ROUND'], W / 2, 280, 74, { rot: 0.03 });
    const sm = project([-0.75, 0.32, 4.45]), o = stateAt(t), R = lerp(0.22, 0.45, o.size), bg = project([0.25, R, 4.3]);
    tag(ctx, t, T('stay lumpy') - 0.1, sc.T.end + 0.2, ['small:', 'lumpy'], 270, 1330, 72, { rot: -0.05 });
    marker(ctx, t, T('stay lumpy'), sc.T.end + 0.2, 290, 1250, sm[0], sm[1] + 40, -0.2, { w: 8 });
    tag(ctx, t, T('Big ones') - 0.05, sc.T.end + 0.2, ['big:', 'ROUND'], 800, 1330, 80, { rot: 0.05 });
    if (t > T('squeezed') - 0.2) {
      const rad = (R * 1.0) / 1, a = project([0.25 + R, R, 4.3]); const px = Math.abs(a[0] - bg[0]) + 70;
      for (let i = 0; i < 8; i++) {
        const an = (i / 8) * TAU, x0 = bg[0] + Math.cos(an) * (px + 90), y0 = bg[1] + Math.sin(an) * (px + 90), x1 = bg[0] + Math.cos(an) * px, y1 = bg[1] + Math.sin(an) * px;
        marker(ctx, t, T('squeezed') - 0.1 + i * 0.03, sc.T.end + 0.2, x0, y0, x1, y1, 0, { w: 7, col: '#ffcf5a' });
      }
      void rad;
    }
  },
  review: (sc) => [T('stay lumpy') + 0.2, T('squeezed round') + 0.4],
};

RLKIT.scenes.lane = {
  sfx(sc, S) { S('whoosh', sc.T.at + 0.05); S('stamp', T('cleared its') + 0.05); S('sweep', T('sweep their') + 0.05); S('ding', T('lane clean') + 0.1); S('blip', T('icy junk') + 0.05); S('whoosh', T('Dwarf planets') - 0.1); S('blip', T('share theirs') + 0.05); },
  gl(sc, t, lt) {
    const k = e2(lt, 0, sc.T.end - sc.T.at), kb = e2(t, T('Dwarf planets') - 0.4, T('Dwarf planets') + 0.6);
    const tgt = v3.lerp([0.6, 0.1, 1.0], [0.9, 0.1, 1.7], kb);
    return { cam: orbitCam(tgt, lerp(7.8, 5.4, kb), lerp(60, 48, kb), lerp(-6, 10, k), 32, 0.03), ...G(t) };
  },
  ui(ctx, sc, t) {
    tag(ctx, t, sc.T.at + 0.05, T('Real planets') - 0.1, ['3', "hasn't CLEARED", 'its path'], W / 2, 290, 78, { rot: -0.03 });
    tag(ctx, t, T('Real planets') - 0.05, T('Dwarf planets') - 0.1, ['real planets:', 'CLEAN lane'], W / 2, 270, 84, { rot: 0.03 });
    tag(ctx, t, T('Dwarf planets') - 0.05, sc.T.end + 0.2, ['dwarf planets:', 'shared with junk'], W / 2, 270, 80, { rot: -0.03 });
    const pl = project([...stateAt(t) && [0, 0, 0]]);
    void pl;
    const pp = (() => { const a = 1.25 - 0.04 * t; return project([DW.RB * Math.cos(a), 0.14, DW.RB * Math.sin(a)]); })();
    tag(ctx, t, T('icy junk') - 0.1, sc.T.end + 0.2, ['Pluto'], 280, 1340, 74, { rot: -0.05 });
    marker(ctx, t, T('icy junk'), sc.T.end + 0.2, 300, 1260, pp[0] - 10, pp[1] + 20, -0.2, { w: 8 });
  },
  review: (sc) => [T('lane clean') + 0.1, T('icy junk') + 0.3],
};

RLKIT.scenes.pluto = {
  sfx(sc, S) { S('whoosh', sc.T.at + 0.05); S('stamp', T('in 2006') + 0.1); },
  gl(sc, t, lt) {
    const a = 1.25 - 0.04 * t, p = [DW.RB * Math.cos(a), 0.07, DW.RB * Math.sin(a)], k = e2(lt, 0, sc.T.end - sc.T.at);
    return { cam: orbitCam(p, lerp(2.4, 1.9, k), lerp(34, 30, k), lerp(20, 30, k), 32, 0.012), ...G(t) };
  },
  ui(ctx, sc, t) {
    tag(ctx, t, sc.T.at + 0.05, sc.T.end + 0.2, ['PLUTO'], W / 2, 280, 104, { rot: -0.03 });
    stamp(ctx, t, T('in 2006') + 0.05, sc.T.end + 0.2, 'DWARF PLANET', W / 2, 520, { size: 74, col: '#b3261e', rot: -0.07, sub: 'since 2006' });
  },
};

RLKIT.scenes.six = {
  sfx(sc, S) { for (let i = 0; i < 5; i++) S('pop', sc.T.at + 0.1 + i / 6); S('riser', T('number six') - 0.5); S('stamp', T('number six') + 0.05); },
  gl(sc, t, lt) {
    const k = e2(lt, 0, sc.T.end - sc.T.at + 0.5);
    return { cam: orbitCam([0.0, 0.15, 4.3], lerp(9.0, 9.8, k), lerp(30, 34, k), lerp(4, -4, k), 32, 0.03), ...G(t) };
  },
  ui(ctx, sc, t) {
    tag(ctx, t, sc.T.at + 0.05, T('If it') - 0.1, ['big enough', 'to be round?'], W / 2, 270, 86, { rot: 0.03 });
    LINE.forEach(([name, r], i) => {
      const tc = i < 5 ? sc.T.at + 0.15 + i / 6 : T('number six') - 0.05;
      const p = project([DW.LX + i * DW.LS, 0.02, DW.LZ + 0.3]);
      tag(ctx, t, tc, DURATION + 1, [name], p[0], p[1] + 34 + (i % 2) * 46, 40, { rot: (i % 2 ? 0.06 : -0.05), tape: false, col: i === 5 ? '#7a2a12' : undefined });
    });
    stamp(ctx, t, T('number six') + 0.05, DURATION + 1, '#6 ?', W / 2, 520, { size: 120, col: '#b3261e', rot: -0.06 });
  },
  review: (sc) => [sc.T.at + 1.0, DURATION - 0.3],
};
