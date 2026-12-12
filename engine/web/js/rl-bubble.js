// Real kit: "Why Soap Bubbles Are Rainbow" (shorts/bubble-colors). One soap bubble in a dark studio, real thin-film
// interference (spectral), gravity drainage swirl, black film, pop with droplets.
'use strict';
RLKIT.accent = '#7ee8ff';
RLKIT.spp = 10;
RLKIT.expo = 1.25;
RLKIT.look = { bloom: 0.4, vig: 0.3, grain: 0.02, sat: 1.7 };

RLKIT.glsl = `
#define MAXT 40.0
#define STEPS 160
const int NLIGHT = 1;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){ L = normalize(vec3(-0.55,0.6,0.6)); col = vec3(3.0); dist = 20.0; soft = 8.0; }
vec3 ambient(vec3 n){ return vec3(0.02); }
float box2(vec2 q, vec2 b, float s){ vec2 d = abs(q) - b; return 1.0 - smoothstep(-s, s, max(d.x, d.y)); }
float softbox(vec3 d, vec3 c, vec2 size, float s){
  float k = dot(d, c); if (k <= 0.0) return 0.0;
  vec3 r = normalize(cross(vec3(0.0,1.0,0.0), c)); vec3 u = cross(c, r);
  vec2 q = vec2(dot(d, r), dot(d, u))/k;
  // window mullions for a believable studio window reflection
  float m = 1.0 - 0.85*(1.0 - smoothstep(0.0, 0.012, abs(q.x))) - 0.85*(1.0 - smoothstep(0.0, 0.012, abs(q.y + 0.1)));
  return box2(q, size, s)*m*(0.75 + 0.25*smoothstep(-size.y, size.y, q.y));
}
vec3 env(vec3 d){
  vec3 c = mix(vec3(0.003,0.004,0.007), vec3(0.016,0.02,0.03), smoothstep(-0.4, 0.9, d.y));
  c += vec3(3.0,2.9,2.75)*softbox(d, normalize(vec3(-0.3,0.25,0.92)), vec2(0.36,0.46), 0.02);
  c += vec3(0.55,0.54,0.52)*smoothstep(-0.05, 0.55, d.z)*(0.75 + 0.25*d.y);
  c += uP[7]*vec3(1.6,1.6,1.7)*softbox(d, normalize(vec3(0.0,0.32,-0.95)), vec2(0.45,0.3), 0.05);
  c += vec3(1.4,1.6,2.1)*softbox(d, normalize(vec3(0.75,0.05,0.65)), vec2(0.05,0.6), 0.02);
  c += vec3(1.2,0.8,0.5)*smoothstep(0.2, 1.0, -d.y)*0.05;
  for (int i = 0; i < 16; i++){
    float fi = float(i);
    vec3 bd = normalize(vec3(h1(fi*3.0)*2.0-1.0, (h1(fi*3.0+1.0)*2.0-1.0)*1.3, -1.2));
    float s = smoothstep(0.99955, 0.9997, dot(d, bd));
    c += s*mix(vec3(1.0,0.55,0.22), vec3(0.35,0.6,1.0), h1(fi*3.0+2.0))*(0.5 + 1.2*h1(fi + 50.0));
  }
  return c;
}
// uP: 0 colourless, 1 drain, 2 black spot, 3 pop, 4 swirl offset, 5 extra bubbles, 6 time since pop
float bubR(vec3 p){ return 1.0 + 0.010*sin(uTime*2.1 + p.y*3.0) + 0.007*sin(uTime*1.7 + p.x*4.0 + 1.0); }
vec2 map(vec3 p){
  vec2 r = vec2(1e5, 0.0);
  if (uP[3] < 1.0) r = vec2(length(p) - bubR(p), 1.0);
  if (uP[5] > 0.0){
    r = opU(r, vec2(length(p - uV[0].xyz) - uV[0].w, 2.0));
    r = opU(r, vec2(length(p - uV[1].xyz) - uV[1].w, 3.0));
  }
  if (uP[6] > 0.0){
    float tp = uP[6];
    for (int i = 0; i < 18; i++){
      float fi = float(i);
      vec3 dir = normalize(vec3(h1(fi*5.0)*2.0-1.0, h1(fi*5.0+1.0)*2.0-0.6, h1(fi*5.0+2.0)*2.0-1.0));
      vec3 c = dir*(1.0 + (1.2 + 2.0*h1(fi*5.0+3.0))*tp) + vec3(0.0, -2.5*tp*tp, 0.0);
      r = opU(r, vec2(length(p - c) - (0.012 + 0.02*h1(fi*5.0+4.0))*(1.0 - smoothstep(0.5, 1.0, tp)), 4.0));
    }
  }
  return r;
}
float thick(vec3 q, float seed){
  float y = q.y;
  float tm = uTime*0.32 + uP[4] + seed;
  vec3 a = q; a.xz = rot(tm*0.55 + y*1.8)*a.xz;
  float n = fbm3(a*2.3 + vec3(seed, -tm*0.45, 0.0), 5);
  float n2 = fbm3(a*6.0 + vec3(0.0, tm*0.8, seed), 3);
  float grad = mix(90.0, 650.0, smoothstep(0.95, -1.0, y));
  float base = mix(300.0, grad, uP[1]);
  float th = base + (n - 0.5)*420.0 + (n2 - 0.5)*110.0;
  th = max(th, 70.0);
  float bs = uP[2];
  if (bs > 0.0){ float edge = 1.0 - bs*0.55 + (n - 0.5)*0.12; th = mix(th, 14.0, smoothstep(edge, edge + 0.06, y)); }
  th = mix(th, 5200.0 + n*1400.0, uP[0]);
  return th;
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat(); m.alb = vec3(1.0); m.spec = 1.0;
  if (id < 1.5){
    float th = thick(normalize(p), 0.0);
    if (uP[3] > 0.0){
      vec3 pp = normalize(vec3(0.25, 0.85, 0.45));
      float ang = acos(clamp(dot(normalize(p), pp), -1.0, 1.0)), rim = uP[3]*PI*1.05;
      if (ang < rim) th = 1e-4; else { th += exp(-(ang - rim)*30.0)*4000.0; m.spec = 1.0 + 3.0*exp(-(ang - rim)*30.0); }
    }
    m.film = th;
  } else if (id < 3.5){
    vec4 b = id < 2.5 ? uV[0] : uV[1];
    m.film = thick(normalize(p - b.xyz), id*7.0);
  } else { m.film = 3500.0; m.spec = 2.0; }
  return m;
}
`;

const T = (s) => cue(s);
const ease2 = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
// shared camera: slow orbit around the bubble
function orbit(t, dist = 8.2, y = 0.35, a0 = -0.15, spd = 0.025) {
  const a = a0 + spd * t; return { pos: [Math.sin(a) * dist, y, Math.cos(a) * dist], tgt: [0, 0.05, 0], fov: 30, aper: 0.09, focus: dist - 0.85 };
}
const BG = [[-1.9, 1.7, -5, 0.55], [2.1, -1.5, -7.5, 0.85]];
function base(t, o = {}) {
  return [o.clr ?? 0, o.drain ?? 0.25, o.black ?? 0, o.pop ?? 0, 0, o.extra ?? 1, o.drops ?? 0];
}

RLKIT.scenes.hook = {
  sfx(sc, S) { S('riser', T('rainbow') - 0.5); S('ding', T('rainbow') + 0.05); },
  gl(sc, t) { return { cam: orbit(t, 8.6 - 0.25 * t), P: base(t, { clr: 1 - ease2(t, T('rainbow') - 0.4, T('rainbow') + 0.5) }), V: BG }; },
  ui(ctx, sc, t) {
    title(ctx, t, 0.2, T('So why') - 0.1, 'SOAP HAS NO COLOUR', W / 2, 300, 66, { ls: '6px' });
    title(ctx, t, T('So why'), sc.T.end + 0.3, 'SO WHY THE', W / 2, 270, 58, { ls: '6px' });
    title(ctx, t, T('rainbow'), sc.T.end + 0.3, 'RAINBOW?', W / 2, 370, 120, { col: RLKIT.accent });
  },
};
RLKIT.scenes.thin = {
  gl(sc, t, lt) {
    const tgt = [-0.33, 0.3, 0.9], k = ease.inOut(clamp(lt / 1.2));
    const far = [-0.9, 0.8, 4.2], near = [-0.18, 0.36, 1.75];
    return { cam: { pos: v3.lerp(far, near, k), tgt, fov: 34, aper: 0.0, focus: Math.hypot(...v3.sub(v3.lerp(far, near, k), tgt)) - 0.02 }, P: base(t, { drain: 0.2 }), V: BG };
  },
  ui(ctx, sc, t, lt) {
    const a = fade(t, sc.T.at + 0.5, sc.T.end + 0.2); if (a <= 0) return;
    const y = 640, gap = 26, x0 = 120, x1 = W - 120;
    ctx.save(); ctx.globalAlpha *= a;
    card(ctx, W / 2, y + 10, W - 140, 400, 1);
    glowLine(ctx, [[x0 + 40, y - gap / 2], [x1 - 40, y - gap / 2]], ease.out(clamp((lt - 0.6) / 0.6)), 4, '#ffffff');
    glowLine(ctx, [[x0 + 40, y + gap / 2], [x1 - 40, y + gap / 2]], ease.out(clamp((lt - 0.7) / 0.6)), 4, '#ffffff');
    const wv = []; const k = clamp((lt - T('wave') + sc.T.at + 0.2) / 0.9);
    for (let x = x0 + 40; x <= x1 - 40; x += 4) wv.push([x, y + 110 + Math.sin((x - t * 220) / 46 * TAU / 2.6) * 34]);
    glowLine(ctx, wv, k, 4, RLKIT.accent);
    callout(ctx, t, sc.T.at + 0.9, sc.T.end + 0.2, 'soap skin', W / 2, y - 110, null, null, { size: 38 });
    callout(ctx, t, T('wave') - 0.1, sc.T.end + 0.2, 'one wave of light', W / 2, y + 205, null, null, { size: 38, col: RLKIT.accent });
    ctx.restore();
  },
};
function rayCard(ctx, t, t0, t1, lt, phase) {
  const a = fade(t, t0, t1); if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a;
  const cx = W / 2, cy = 560; card(ctx, cx, cy, W - 140, 520, 1);
  const y1 = cy + 90, y2 = cy + 150;
  ctx.fillStyle = 'rgba(126,232,255,0.18)'; ctx.fillRect(130, y1, W - 260, y2 - y1);
  glowLine(ctx, [[130, y1], [W - 130, y1]], 1, 3, '#ffffff'); glowLine(ctx, [[130, y2], [W - 130, y2]], 1, 3, '#ffffff');
  const pIn = [[250, cy - 200], [470, y1]];
  glowLine(ctx, pIn, clamp(phase / 0.3), 6, '#fff3c4', { head: true });
  glowLine(ctx, [[470, y1], [690, cy - 200]], clamp((phase - 0.3) / 0.25), 6, '#ffd166', { head: true });
  glowLine(ctx, [[470, y1], [530, y2], [590, y1], [810, cy - 200]], clamp((phase - 0.55) / 0.3), 6, RLKIT.accent, { head: true });
  ctx.restore();
}
RLKIT.scenes.bounce = {
  sfx(sc, S) { S('blip', T('outside')); S('blip', T('inside')); S('ding', T('overlap')); },
  gl(sc, t) { return { cam: orbit(t, 6.4, 0.9), P: base(t, { drain: 0.35 }), V: BG }; },
  ui(ctx, sc, t, lt) {
    const ph = clamp(inv(sc.T.at + 0.3, T('inside') + 0.6, t));
    rayCard(ctx, t, sc.T.at + 0.2, sc.T.end + 0.2, lt, ph);
    callout(ctx, t, T('outside') - 0.1, sc.T.end + 0.2, 'outside', 640, 400, null, null, { size: 34, col: '#ffd166' });
    callout(ctx, t, T('inside') - 0.1, sc.T.end + 0.2, 'inside', 860, 470, null, null, { size: 34, col: RLKIT.accent });
    title(ctx, t, T('overlap'), sc.T.end + 0.2, 'THEY OVERLAP', W / 2, 1000, 64, { ls: '4px' });
  },
};
function waveCard(ctx, t, inPhase, k, label, col) {
  const cx = W / 2, cy = 620; card(ctx, cx, cy, W - 140, 600, 1);
  const pts = (y0, ph, amp) => { const p = []; for (let x = 150; x <= W - 150; x += 4) p.push([x, y0 + Math.sin((x - t * 180) / 130 * TAU / 2 + ph) * amp]); return p; };
  const ph = inPhase ? 0 : Math.PI;
  glowLine(ctx, pts(cy - 200, 0, 40), k, 4, '#ffd166');
  glowLine(ctx, pts(cy - 90, ph, 40), k, 4, RLKIT.accent);
  ctx.save(); ctx.globalAlpha *= 0.8; shadowText(ctx, '+', 90, cy - 145, 54, '#fff'); ctx.restore();
  glowLine(ctx, pts(cy + 110, 0, inPhase ? 80 : 0), clamp((k - 0.4) / 0.6), 7, col);
  shadowText(ctx, label, cx, cy + 240, 70, col, { ls: '4px' });
}
RLKIT.scenes.cancel = {
  sfx(sc, S) { S('buzz', T('cancels') + 0.1); S('ding', T('stronger')); },
  gl(sc, t) { return { cam: orbit(t, 5.6, -0.3, 0.2), P: base(t, { drain: 0.5 }), V: BG }; },
  ui(ctx, sc, t) {
    const second = t >= T('At others') - 0.1;
    const a = fade(t, sc.T.at + 0.2, sc.T.end + 0.2); if (a <= 0) return;
    ctx.save(); ctx.globalAlpha *= a;
    if (!second) waveCard(ctx, t, false, clamp(inv(sc.T.at + 0.3, T('cancels') + 0.4, t)), 'CANCEL', '#ff6b6b');
    else waveCard(ctx, t, true, clamp(inv(T('At others') - 0.1, T('stronger') + 0.3, t)), 'STRONGER', '#ffd166');
    ctx.restore();
  },
};
RLKIT.scenes.gravity = {
  sfx(sc, S) { S('whooshDown', T('down') - 0.2); },
  gl(sc, t, lt) { return { cam: orbit(t, 7.0, 0.2, 0.35), P: [0, ease2(t, sc.T.at, sc.T.at + 2.5) * 0.7 + 0.3, 0, 0, lt * 0.9, 1, 0], V: BG }; },
  ui(ctx, sc, t, lt) {
    const k = ease.out(clamp((lt - 0.5) / 1.0));
    glowLine(ctx, [[150, 560], [150, 560 + 700 * k]], 1, 6, '#ffffff', { head: k > 0.05, alpha: fade(t, sc.T.at + 0.4, sc.T.end + 0.2) });
    title(ctx, t, sc.T.at + 0.3, sc.T.end + 0.2, 'GRAVITY', W / 2, 300, 96, { ls: '10px' });
    const top = project([0, 1, 0.1]), bot = project([0, -0.95, 0.3]);
    callout(ctx, t, T('thickness') - 0.2, sc.T.end + 0.2, 'thin', W - 190, top[1] + 60, top[0] + 60, top[1] + 30, { size: 40 });
    callout(ctx, t, T('thickness'), sc.T.end + 0.2, 'thick', W - 190, bot[1] - 60, bot[0] + 80, bot[1] - 30, { size: 40 });
  },
};
RLKIT.scenes.black = {
  sfx(sc, S) { S('stamp', T('black')); },
  gl(sc, t, lt) {
    const c = orbit(t, 5.6, 1.5, -0.25); c.tgt = [0, 0.35, 0];
    return { cam: c, P: [0, 1, ease2(t, T('black') - 0.5, T('black') + 1.5) * 0.85 + ease2(t, T('make'), sc.T.end) * 0.15, 0, 1.5 + lt * 0.9, 1, 0, 0], V: BG };
  },
  ui(ctx, sc, t) {
    const p = project([-0.15, 0.93, 0.3]);
    callout(ctx, t, T('black') + 0.2, sc.T.end + 0.1, 'black film', W / 2 + 120, 330, p[0], p[1], { size: 44, sub: 'too thin for colour' });
  },
};
RLKIT.scenes.pop = {
  sfx(sc, S) { S('riser', T('pop') - 0.6); S('pop', T('pop')); },
  gl(sc, t, lt) {
    const tp = t - T('pop'), c = orbit(t, 6.5 - 0.6 * ease2(t, sc.T.at, T('pop')), 1.4, 0.3);
    c.tgt = [0, 0.3, 0];
    return { cam: c, P: [0, 1, 1, clamp(tp / 0.07), 2.6 + lt * 0.9, 1, Math.max(0, tp), 0], V: BG };
  },
  ui(ctx, sc, t) { title(ctx, t, T('pop') + 0.35, DURATION + 1, 'POP.', W / 2, 860, 130, { col: RLKIT.accent, ls: '8px' }); },
  review: (sc) => [sc.T.at + 0.5, T('pop') + 0.04, T('pop') + 0.6],
};
