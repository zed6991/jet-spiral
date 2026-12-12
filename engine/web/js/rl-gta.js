// Real kit: "Why GTA 6 Took 13 Years" (shorts/gta-years). An original neon miniature city at dusk (no game assets), a desert of
// mesas, and a 2D graph overlay that shows pairs of systems exploding: 10 nodes = 45 lines, 100 nodes = 4,950 lines.
'use strict';
RLKIT.accent = '#ff7ac6';
RLKIT.spp = 10;
RLKIT.look = { bloom: 0.55, vig: 0.3, grain: 0.016, sat: 1.1 };
RLKIT.glsl = `
#define MAXT 90.0
#define STEPS 200
// uScene 0 city, 1 desert. uP: 0 time, 1 grow 0..1, 2 dim, 3 alarm red
const int NLIGHT = 2;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  if (i == 0){ L = normalize(vec3(-0.75, 0.22, -0.5)); col = vec3(3.6, 1.7, 1.0); dist = 60.0; soft = 10.0; }
  else { L = normalize(vec3(0.5, 0.75, 0.4)); col = vec3(0.3, 0.32, 0.6); dist = 60.0; soft = 8.0; }
}
vec3 ambient(vec3 n){ return mix(vec3(0.05, 0.03, 0.05), vec3(0.12, 0.1, 0.2), 0.5 + 0.5*n.y)*(uScene == 1 ? 9.0 : 1.0 - 0.7*uP[2]); }
vec3 env(vec3 d){
  float y = clamp(d.y, -0.1, 1.0);
  vec3 c = mix(vec3(1.5, 0.55, 0.32), vec3(0.62, 0.2, 0.42), smoothstep(0.0, 0.16, y));
  c = mix(c, vec3(0.1, 0.08, 0.24), smoothstep(0.12, 0.42, y));
  c = mix(c, vec3(0.02, 0.025, 0.08), smoothstep(0.4, 0.9, y));
  vec3 s = normalize(vec3(-0.75, 0.1, -0.6));
  c += vec3(6.0, 2.6, 1.0)*smoothstep(0.9975, 0.9992, dot(d, s)) + vec3(1.0, 0.4, 0.2)*pow(max(dot(d, s), 0.0), 24.0)*0.7;
  return c*(1.0 - 0.75*uP[2]);
}
vec2 cellOf(vec2 p){ return floor(p/1.6 + 0.5); }
float bh(vec2 c){
  float r = h2(ivec2(c) + 91), core = exp(-dot(c, c)/34.0);
  float h = 0.45 + 1.3*r*r + 5.6*core*h2(ivec2(c) + 17);
  float grow = smoothstep(0.0, 0.5, uP[1]*1.6 - 0.09*length(c));
  return h*grow;
}
float city(vec3 p, out vec2 hitC){
  vec2 c0 = cellOf(p.xz); float best = 1e5; hitC = c0;
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++){
    vec2 c = c0 + vec2(float(i), float(j)); if (abs(c.x) > 13.0 || abs(c.y) > 13.0) continue;
    float h = bh(c); if (h < 0.01) continue;
    vec2 b = vec2(0.42 + 0.18*h2(ivec2(c) + 5), 0.42 + 0.18*h2(ivec2(c) + 6));
    vec3 q = p - vec3(c.x*1.6, h*0.5, c.y*1.6);
    float d = sdBox(q, vec3(b.x, h*0.5, b.y));
    if (d < best){ best = d; hitC = c; }
  }
  return min(best, 1.7);   // the 3x3 search only guarantees this far: a taller tower two cells away may be closer
}
float mesa(vec3 p, vec2 c, float r, float h){
  vec3 q = p - vec3(c.x, h*0.5, c.y); float a = atan(q.z, q.x);
  float rr = r + 0.7*sin(a*3.0 + c.x) + 0.35*sin(a*7.0 + c.y) - 0.1*q.y;
  vec2 w = vec2(length(q.xz) - rr, abs(q.y) - h*0.5);
  return min(max(w.x, w.y), 0.0) + length(max(w, 0.0));
}
float terrain(vec3 p){
  float d = p.y - 0.25*noise3(vec3(p.x*0.5, 1.0, p.z*0.5));
  d = min(d, mesa(p, vec2(-7.0, -14.0), 4.5, 4.4));
  d = min(d, mesa(p, vec2(9.0, -24.0), 6.0, 6.6));
  d = min(d, mesa(p, vec2(-2.0, -40.0), 9.0, 9.2));
  return (d - 0.07*noise3(p*vec3(1.6, 3.2, 1.6)))*0.8;
}
vec2 map(vec3 p){
  if (uScene == 1) return vec2(terrain(p), 3.0);
  vec2 r = vec2(p.y, 1.0), c; float d = city(p, c); return opU(r, vec2(d, 2.0));
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (id < 1.5){
    vec2 g = abs(fract(p.xz/1.6 + 0.5) - 0.5)*1.6, c = cellOf(p.xz);
    float road = step(0.62, max(g.x, g.y));
    m.alb = mix(vec3(0.05, 0.05, 0.065), vec3(0.018, 0.018, 0.024), road); m.rough = mix(0.5, 0.35, road); m.spec = 0.7;
    float ang = g.x > g.y ? p.z : p.x, lane = g.x > g.y ? p.x : p.z, side = fract(lane/1.6) < 0.5 ? 1.0 : -1.0;
    float k = fract((ang + side*uP[0]*1.1)/1.6 + 0.17*h2(ivec2(floor(lane/1.6 + 0.5), 3)));
    float car = road*smoothstep(0.1, 0.0, abs(k - 0.5))*smoothstep(0.09, 0.02, abs(max(g.x, g.y) - 0.7));
    m.emit = (side > 0.0 ? vec3(1.0, 0.88, 0.6) : vec3(1.0, 0.12, 0.08))*car*5.0*(1.0 - uP[2]);
  } else if (id < 2.5){
    vec2 c; city(p, c); float h = bh(c), h1k = h2(ivec2(c) + 21);
    vec3 tint = h1k > 0.66 ? vec3(0.8, 0.5, 0.6) : h1k > 0.33 ? vec3(0.35, 0.5, 0.66) : vec3(0.75, 0.65, 0.5);
    m.alb = tint*0.42*(1.0 - 0.7*uP[2]); m.rough = 0.35; m.spec = 1.0;
    if (n.y > 0.5){ m.rough = 0.85; m.spec = 0.2; }
    if (abs(n.y) < 0.5 && p.y < h - 0.02){
      vec2 u = abs(n.x) > 0.5 ? p.zy : p.xy; vec2 w = u*vec2(15.0, 12.0); ivec2 i = ivec2(floor(w)); vec2 f = fract(w);
      float win = smoothstep(0.12, 0.2, min(f.x, 1.0 - f.x))*smoothstep(0.1, 0.2, min(f.y, 1.0 - f.y));
      float lit = step(0.66, h3(ivec3(i, int(c.x*7.0 + c.y*13.0)))) * smoothstep(0.0, 0.3, uP[1] - 0.45);
      vec3 wc = h2(i + 3) > 0.8 ? vec3(0.5, 0.8, 1.0) : vec3(1.0, 0.72, 0.38);
      m.emit = wc*win*lit*1.6*(1.0 - 0.8*uP[2]); m.rough = mix(0.5, 0.1, win);
      float band = h1k > 0.72 ? smoothstep(0.03, 0.0, abs(fract(p.y*1.4 + h1k) - 0.5)) : 0.0;
      m.emit += mix(vec3(1.0, 0.2, 0.65), vec3(0.2, 0.9, 1.0), step(0.86, h1k))*band*3.0*(1.0 - 0.7*uP[2]);
      m.emit = mix(m.emit, vec3(1.0, 0.1, 0.1)*win*lit*2.4, uP[3]*step(0.5, h3(ivec3(i, 3))));
    }
  } else {
    m.alb = mix(vec3(0.46, 0.2, 0.1), vec3(0.66, 0.34, 0.16), fbm3(p*vec3(0.5, 4.0, 0.5), 3)); m.rough = 0.8; m.spec = 0.3;
  }
  return m;
}
`;
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const PINK = RLKIT.accent, CY = '#54e6ff', RED = '#ff5050', AMB = '#ffb65c';
function cam(pos, tgt, fov = 36, aper = 0.0) { return { pos, tgt, fov, aper, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const P = (o = {}, t = 0) => [t, o.grow ?? 1, o.dim ?? 0, o.alarm ?? 0];
const orbit = (a, r, y, tg = [0, 2, 0], fov = 36) => cam([Math.cos(a) * r, y, Math.sin(a) * r], tg, fov);
function rng(i) { const x = Math.sin(i * 127.1 + 3.3) * 43758.5453; return x - Math.floor(x); }
// layout: n nodes on a sunflower disc; returns [[x,y]]
const nodes = (n, R, cx = W / 2, cy = 850) => Array.from({ length: n }, (_, i) => { const r = R * Math.sqrt((i + 0.5) / n), a = i * 2.39996; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
function graph(ctx, N, k, lw, o = {}) {
  const pts = nodes(N, o.R ?? 400), pairs = []; for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) pairs.push([i, j]);
  const order = pairs.map((q, i) => [rng(i * 1.7), q]).sort((a, b) => a[0] - b[0]);
  const m = Math.floor(order.length * k);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = lw; ctx.strokeStyle = o.col ?? CY; ctx.globalAlpha = (o.a ?? 0.55);
  ctx.beginPath(); for (let i = 0; i < m; i++) { const [a, b] = order[i][1]; ctx.moveTo(...pts[a]); ctx.lineTo(...pts[b]); } ctx.stroke();
  if (o.brk) { ctx.strokeStyle = RED; ctx.globalAlpha = 1; ctx.lineWidth = lw * 2.4; ctx.beginPath(); for (let i = 0; i < o.brk.length; i++) { const q = order[o.brk[i] % Math.max(1, m)]; if (q) { ctx.moveTo(...pts[q[1][0]]); ctx.lineTo(...pts[q[1][1]]); } } ctx.stroke(); }
  ctx.restore();
  ctx.save(); pts.forEach((q, i) => { ctx.fillStyle = '#fff'; ctx.shadowColor = o.col ?? CY; ctx.shadowBlur = 18; ctx.beginPath(); ctx.arc(q[0], q[1], o.r ?? 12, 0, TAU); ctx.fill(); }); ctx.restore();
  return m;
}
RLKIT.under = (ctx) => { for (const [a, b, c] of [[0, 620, 'to bottom'], [1360, 1720, 'mid']]) { const g = ctx.createLinearGradient(0, a, 0, b);
  if (c === 'mid') { g.addColorStop(0, 'rgba(6,3,14,0)'); g.addColorStop(0.45, 'rgba(6,3,14,0.72)'); g.addColorStop(1, 'rgba(6,3,14,0)'); } else { g.addColorStop(0, 'rgba(6,3,14,0.75)'); g.addColorStop(0.7, 'rgba(6,3,14,0.5)'); g.addColorStop(1, 'rgba(6,3,14,0)'); }
  ctx.fillStyle = g; ctx.fillRect(0, a, W, b - a); } };
RLKIT.scenes.hook = {
  sfx(sc, S) { S('ding', T('twenty thirteen')); S('riser', T('due') - 0.3); S('stamp', T('November')); S('boom', T('thirteen years')); },
  gl(sc, t, lt) { const g = E(t, 0.0, T('thirteen years') + 0.3);
    return { id: 0, cam: orbit(1.7 + 0.05 * lt, 25 - 3 * g, 13 - 3 * g, [0, 1.8, 0], 34), P: P({ grow: 0.1 + 0.9 * g }, t) }; },
  ui(ctx, sc, t) { const y = Math.floor(lerp(2013, 2026, E(t, T('due') - 0.1, T('thirteen years') - 0.15)));
    title(ctx, t, 0.1, sc.T.end + 0.3, String(y), W / 2, 330, 190, { col: '#fff', ls: '6px' });
    title(ctx, t, T('due') - 0.05, T('thirteen years') - 0.05, 'NOV 19, 2026', W / 2, 480, 72, { col: PINK, ls: '4px' });
    title(ctx, t, T('thirteen years') - 0.05, sc.T.end + 0.3, '13 YEARS', W / 2, 480, 112, { col: PINK, ls: '4px' }); },
};
RLKIT.scenes.why = {
  sfx(sc, S) { S('ding', T('long')); },
  gl(sc, t, lt) { return { id: 0, cam: orbit(1.3 - 0.06 * lt, 17, 2.6, [0, 7.5, 0], 40), P: P({}, t) }; },
  ui(ctx, sc, t) { title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.3, 'WHY SO LONG?', W / 2, 300, 110, { ls: '3px', maxW: 1000 }); },
};
RLKIT.scenes.rdr = {
  sfx(sc, S) { S('blip', T('busy')); S('whoosh', T('Red Dead') - 0.2); S('blip', T('The big')); S('stamp', T('twenty eighteen')); },
  gl(sc, t, lt) { return { id: 1, cam: cam([-2 + 0.3 * lt, 2.6, 16 - 0.3 * lt], [0, 5.6, -20], 38), P: P({}, t) }; },
  ui(ctx, sc, t) { title(ctx, t, sc.T.at + 0.1, T('The big') - 0.05, 'FIRST, ANOTHER GAME', W / 2, 270, 70, { ls: '3px', maxW: 1000 });
    title(ctx, t, T('Red Dead') - 0.1, T('The big') - 0.05, 'RED DEAD REDEMPTION 2', W / 2, 380, 68, { col: AMB, ls: '2px', maxW: 1000 });
    title(ctx, t, T('The big') - 0.1, sc.T.end + 0.3, 'BIG PUSH BEGINS', W / 2, 270, 80, { ls: '3px', maxW: 1000 });
    title(ctx, t, T('twenty eighteen') - 0.1, sc.T.end + 0.3, '2018', W / 2, 410, 170, { col: AMB, ls: '4px' }); },
};
RLKIT.scenes.chaos = {
  sfx(sc, S) { S('buzz', T('pandemic')); S('glitch', T('leak')); },
  gl(sc, t, lt) { const al = E(t, T('pandemic') - 0.1, T('pandemic') + 0.2); return { id: 0, cam: orbit(2.5 + 0.05 * lt, 17, 9, [0, 1.5, 0]), P: P({ dim: 0.55 * al, alarm: 0.9 * al }, t) }; },
  ui(ctx, sc, t) { stamp(ctx, t, T('pandemic') - 0.05, sc.T.end + 0.3, '2020 PANDEMIC', W / 2, 290, { size: 76, col: RED, rot: -0.05 });
    stamp(ctx, t, T('leak') - 0.05, sc.T.end + 0.3, '2022 HUGE LEAK', W / 2, 440, { size: 76, col: AMB, rot: 0.03 }); },
};
RLKIT.scenes.math = {
  sfx(sc, S) { S('stamp', T('math')); S('blip', T('game world')); S('ding', T('everything touches')); },
  gl(sc, t, lt) { return { id: 0, cam: orbit(3.4 + 0.08 * lt, 13, 8, [0, 2.2, 0]), P: P({ dim: 0.3 * E(t, T('math'), T('math') + 0.6) }, t) }; },
  ui(ctx, sc, t) { title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.3, 'THE HARDEST PART:', W / 2, 270, 72, { ls: '3px', maxW: 1000 });
    title(ctx, t, T('math') - 0.1, sc.T.end + 0.3, 'MATH', W / 2, 420, 200, { col: CY, ls: '8px' });
    title(ctx, t, T('everything touches') - 0.1, sc.T.end + 0.3, 'everything touches everything', W / 2, 1330, 54, { weight: 700, maxW: 1000 }); },
};
const LAB = ['CARS', 'WEATHER', 'POLICE', 'CROWDS'];
RLKIT.scenes.touch = {
  sfx(sc, S) { ['Cars', 'weather', 'police', 'crowds'].forEach((w) => S('blip', T(w))); },
  gl(sc, t, lt) { return { id: 0, cam: orbit(4.2 + 0.08 * lt, 11, 6.5, [0, 2, 0]), P: P({ dim: 0.72 }, t) }; },
  ui(ctx, sc, t) { const cs = ['Cars', 'weather', 'police', 'crowds'], pos = [[W * 0.28, 620], [W * 0.72, 620], [W * 0.28, 1080], [W * 0.72, 1080]];
    pos.forEach((q, i) => { const c0 = T(cs[i]), a = fade(t, c0 - 0.05, sc.T.end + 0.3, 0.2); if (a <= 0) return;
      for (let j = 0; j < i; j++) glowLine(ctx, [pos[j], q], clamp((t - c0) * 2.6), 4, CY, { alpha: a * 0.8 });
      card(ctx, q[0], q[1], 310, 110, a); shadowText(ctx, LAB[i], q[0], q[1], 48, '#fff', { weight: 800, maxW: 280 }); }); },
};
RLKIT.scenes.ten = {
  sfx(sc, S) { S('ding', T('Ten systems')); for (let i = 0; i < 12; i++) S('blip', T('forty five') - 0.7 + i * 0.07, { gain: -22 }); S('stamp', T('pairs')); },
  gl(sc, t, lt) { return { id: 0, cam: orbit(5 + 0.04 * lt, 15, 8, [0, 2, 0]), P: P({ dim: 0.85 }, t) }; },
  ui(ctx, sc, t) { const k = E(t, T('Ten systems') + 0.1, T('pairs') + 0.1), a = fade(t, sc.T.at, sc.T.end + 0.3); ctx.save(); ctx.globalAlpha *= a;
    ctx.fillStyle = 'rgba(4,4,12,0.55)'; ctx.fillRect(0, 0, W, H); const m = graph(ctx, 10, k, 5, { r: 20, a: 0.8, R: 430 }); ctx.restore();
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.3, '10 SYSTEMS', W / 2, 270, 84, { ls: '3px' });
    shadowText(ctx, `${m} PAIRS`, W / 2, 400, 100, CY, { weight: 800 }); },
};
RLKIT.scenes.hundred = {
  sfx(sc, S) { for (let i = 0; i < 18; i++) S('blip', T('A hundred') + 0.2 + i * 0.07, { gain: -22 }); S('boom', T('almost five')); S('buzz', T('any pair')); S('glitch', T('break')); },
  gl(sc, t, lt) { return { id: 0, cam: orbit(5.3 + 0.04 * lt, 15, 8, [0, 2, 0]), P: P({ dim: 0.9, alarm: E(t, T('break') - 0.2, T('break') + 0.3) * 0.6 }, t) }; },
  ui(ctx, sc, t) { const k = E(t, T('A hundred') + 0.1, T('almost five') + 0.5), a = fade(t, sc.T.at, sc.T.end + 0.3);
    const brk = t > T('any pair') ? Array.from({ length: Math.min(70, 2 + Math.floor((t - T('any pair')) * 34)) }, (_, i) => i * 53 + Math.floor(t * 8) * 7) : null;
    ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = 'rgba(4,4,12,0.6)'; ctx.fillRect(0, 0, W, H); const m = graph(ctx, 100, k, 1.3, { R: 480, r: 7, a: 0.27, brk }); ctx.restore();
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.3, '100 SYSTEMS', W / 2, 270, 84, { ls: '3px' });
    shadowText(ctx, `${m.toLocaleString('en-US')} PAIRS`, W / 2, 400, 100, t > T('any pair') ? RED : CY, { weight: 800 });
    if (t > T('break') - 0.1) stamp(ctx, t, T('break') - 0.05, sc.T.end + 0.3, 'ANY PAIR CAN BREAK', W / 2, 1330, { size: 58, col: RED }); },
};
RLKIT.scenes.harder = {
  sfx(sc, S) { S('ding', T('twice as big')); S('stamp', T('four times')); },
  gl(sc, t, lt) { return { id: 0, cam: orbit(6 + 0.05 * lt, 20 + 2 * ease.out(clamp(lt / 4)), 11, [0, 1.8, 0]), P: P({ dim: 0.2 }, t) }; },
  ui(ctx, sc, t) { title(ctx, t, T('twice as big') - 0.1, sc.T.end + 0.3, '2× BIGGER', W / 2, 280, 104, { ls: '3px' });
    const k = 1 + 0.4 * (1 - ease.out(clamp(inv(T('four times'), T('four times') + 0.25, t)))); ctx.save(); ctx.translate(W / 2, 420); ctx.scale(k, k);
    title(ctx, t, T('four times') - 0.05, sc.T.end + 0.3, '4× HARDER', 0, 0, 124, { col: RED, ls: '3px', d: 0.15 }); ctx.restore(); },
};
RLKIT.scenes.outro = {
  sfx(sc, S) { S('stamp', T('went')); },
  gl(sc, t, lt) { const k = ease.out(clamp(lt / 4)); return { id: 0, cam: orbit(1.1 + 0.08 * lt, 16 + 8 * k, 4 + 10 * k, [0, 2.2, 0], 34), P: P({}, t) }; },
  ui(ctx, sc, t) { title(ctx, t, sc.T.at + 0.1, DURATION + 1, "THAT'S WHERE", W / 2, 280, 84, { ls: '4px' });
    stamp(ctx, t, T('thirteen years went') , DURATION + 1, '13 YEARS WENT', W / 2, 420, { size: 96, col: PINK, rot: -0.04 }); },
};
