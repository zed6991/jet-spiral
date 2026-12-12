// Real kit: "Why Are Clear Winter Nights So Cold?" (shorts/winter-sky). A snowy village diorama on a round wooden plinth
// under a starry sky: three houses with snow-capped roofs and warm windows, pines, a wet road, sparkling snow and frost.
// A thermal-camera mode wipes across the set (ironbow palette, temperature per material x a global warmth that cools on a
// clear night), and a volumetric cloud deck rolls in and glows warm underneath when it sends heat back down.
'use strict';
RLKIT.accent = '#ffb03a';
RLKIT.spp = 12;
RLKIT.shutter = 0.4;
RLKIT.look = { bloom: 0.5, vig: 0.26, grain: 0.018, sat: 1.05, fill: 4.0, backdrop: [0.03, 0.05, 0.11] };
RLKIT.expo = 1.5;
RLKIT.glsl = `
#define MAXT 40.0
#define STEPS 200
#define HAS_VOLUME
// uP: 0 t, 1 thermal wipe x (-4 none .. 4 all), 2 warmth, 3 clouds, 4 frost, 5 cloud back-glow, 6 windows, 7 stars
const int NLIGHT = 2;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  if (i == 0){ L = normalize(vec3(-0.45, 0.7, -0.55)); col = vec3(0.75, 0.9, 1.35)*(1.0 - 0.55*uP[3]); dist = 30.0; soft = 16.0; }
  else { L = normalize(vec3(0.7, 0.35, 0.6)); col = vec3(0.25, 0.3, 0.45); dist = 30.0; soft = 10.0; }
}
vec3 ambient(vec3 n){ return vec3(0.03, 0.045, 0.08)*(0.5 + 0.5*n.y) + vec3(0.05, 0.025, 0.01)*uP[5]*max(n.y, 0.0); }
vec3 stars(vec3 d){
  vec3 q = d*210.0; ivec3 i = ivec3(floor(q)); float r = h3(i);
  float s = r > 0.9965 ? smoothstep(0.45, 0.0, length(fract(q) - 0.5)) : 0.0;
  vec3 c = mix(vec3(0.7, 0.8, 1.0), vec3(1.0, 0.85, 0.7), h3(i + 3));
  float band = exp(-pow(dot(d, normalize(vec3(0.5, 0.2, -0.85))), 2.0)*14.0);
  float neb = pow(fbm3(d*3.0 + 5.0, 5), 2.5)*band;
  return (c*s*(1.4 + 5.0*h3(i + 7))*(0.4 + 0.6*sin(uP[0]*3.0 + r*40.0)*0.5 + 0.5) + vec3(0.12, 0.13, 0.22)*neb)*uP[7];
}
vec3 env(vec3 d){
  vec3 sky = mix(vec3(0.004, 0.006, 0.014), vec3(0.012, 0.02, 0.045), smoothstep(0.5, -0.1, d.y));
  sky += stars(d)*smoothstep(-0.05, 0.15, d.y);
  if (BOUNCE == 1) sky += vec3(0.6, 0.7, 0.9)*smoothstep(0.9, 0.95, dot(d, normalize(vec3(-0.45, 0.7, -0.55))));
  return sky;
}
float sdEll(vec3 p, vec3 r){ float k0 = length(p/r), k1 = length(p/(r*r)); return k0*(k0 - 1.0)/k1; }
float drift(vec2 xz){ return 0.3 + 0.045*fbm3(vec3(xz*1.3, 1.0), 3); }
const vec3 HP[3] = vec3[3](vec3(-0.95, 0.0, -0.35), vec3(0.75, 0.0, -0.75), vec3(0.35, 0.0, 0.85));
const float HY[3] = float[3](0.5, -0.35, 0.15);
vec2 house(vec3 p, int i){
  vec3 q = p - HP[i]; q.xz = rot(HY[i])*q.xz; q.y -= 0.3;
  float s = i == 1 ? 1.2 : 1.0; q /= s;
  float body = sdBox(q - vec3(0.0, 0.26, 0.0), vec3(0.34, 0.26, 0.44));
  vec3 r = q - vec3(0.0, 0.52, 0.0);
  float roof = max(abs(r.x)*0.62 + r.y*0.78 - 0.24, max(-r.y, abs(r.z) - 0.5)) - 0.01;
  float snow = max(abs(r.x)*0.62 + (r.y - 0.045)*0.78 - 0.245, max(-(r.y - 0.04), abs(r.z) - 0.53)) - 0.02;
  float chim = sdBox(q - vec3(0.17, 0.75, -0.2), vec3(0.06, 0.16, 0.06));
  vec2 res = vec2(body*s, 4.0 + float(i)*0.1);
  res = opU(res, vec2(roof*s, 7.0)); res = opU(res, vec2(snow*s, 5.0)); res = opU(res, vec2(chim*s, 7.0));
  return res;
}
const vec3 TP[6] = vec3[6](vec3(-1.5, 0.0, 0.55), vec3(-0.35, 0.0, -1.35), vec3(1.55, 0.0, 0.2), vec3(-1.15, 0.0, 1.35), vec3(1.25, 0.0, 1.25), vec3(-0.2, 0.0, 0.1));
float tree(vec3 p, int i){
  vec3 q = p - TP[i]; float s = 0.8 + 0.4*h1(float(i)*7.0); q /= s; q.y -= 0.3;
  if (length(q.xz) > 0.5 || q.y > 1.3) return (max(length(q.xz) - 0.4, q.y - 1.25) + 0.05)*s;
  float d = sdCyl(q - vec3(0.0, 0.1, 0.0), 0.04, 0.12);
  for (int k = 0; k < 3; k++){ float fk = float(k); float y0 = 0.18 + fk*0.28, h = 0.55 - fk*0.08, r0 = 0.36 - fk*0.08;
    vec3 c = q - vec3(0.0, y0, 0.0); float rad = r0*(1.0 - clamp(c.y/h, 0.0, 1.0));
    d = min(d, max((length(c.xz) - rad)*0.8, max(-c.y, c.y - h))); }
  return d*s;
}
vec2 map(vec3 p){
  vec2 res = vec2(p.y + 0.0, 1.0);
  float r = length(p.xz);
  float plinth = sdCyl(p - vec3(0.0, 0.14, 0.0), 2.3, 0.14) - 0.02;
  res = opU(res, vec2(plinth, 2.0));
  float top = max(p.y - drift(p.xz), r - 2.25);
  res = opU(res, vec2(max(top, -p.y + 0.2)*0.9, 3.0));
  if (r < 2.4 && p.y < 2.0){
    for (int i = 0; i < 3; i++){ vec2 h = house(p, i); if (h.x < res.x) res = h; }
    float tr = 1e3; for (int i = 0; i < 6; i++) tr = min(tr, tree(p, i)); res = opU(res, vec2(tr, 6.0));
  }
  return res;
}
// ironbow-like thermal palette
vec3 iron(float x){ x = clamp(x, 0.0, 1.0);
  vec3 a = mix(vec3(0.02, 0.0, 0.12), vec3(0.45, 0.0, 0.55), smoothstep(0.0, 0.3, x));
  a = mix(a, vec3(0.95, 0.15, 0.1), smoothstep(0.25, 0.55, x)); a = mix(a, vec3(1.0, 0.65, 0.05), smoothstep(0.5, 0.8, x));
  return mix(a, vec3(1.0, 0.98, 0.8), smoothstep(0.8, 1.0, x)); }
vec3 coldPal(float x){ return mix(vec3(0.0, 0.02, 0.15), vec3(0.15, 0.55, 1.0), clamp(x, 0.0, 1.0)); }
float roadMask(vec3 p){ return smoothstep(0.24, 0.2, abs(p.z - 0.32 - 0.22*sin(p.x*1.4))); }
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat(); float temp = 0.3;
  if (id < 1.5){ m.alb = vec3(0.02); m.rough = 0.25; temp = -1.0; }
  else if (id < 2.5){ m.alb = vec3(0.16, 0.09, 0.05)*(0.8 + 0.4*fbm3(p*vec3(30.0, 3.0, 30.0), 3)); m.rough = 0.35; temp = -1.0; }
  else if (id < 3.5){
    float rd0 = roadMask(p);
    m.alb = vec3(0.82, 0.86, 0.92); m.rough = 0.55; m.sss = 0.6; m.sssCol = vec3(0.6, 0.8, 1.0);
    float sp = step(0.9985 - 0.004*uP[4], h3(ivec3(floor(p*260.0))));
    m.emit = vec3(0.8, 0.9, 1.0)*sp*(0.6 + 1.5*uP[4]);
    m.alb = mix(m.alb, vec3(0.04, 0.045, 0.05), rd0); m.rough = mix(m.rough, 0.12, rd0); m.sss *= 1.0 - rd0;
    float lane = rd0*smoothstep(0.015, 0.0, abs(p.z - 0.32 - 0.22*sin(p.x*1.4)))*step(0.5, fract(p.x*2.5));
    m.alb = mix(m.alb, vec3(0.8, 0.7, 0.3), lane);
    temp = mix(0.32, 0.5, rd0);
  } else if (id < 4.5){
    int i = int(floor((id - 4.0)*10.0 + 0.5));
    vec3 cols[3] = vec3[3](vec3(0.5, 0.1, 0.08), vec3(0.82, 0.76, 0.62), vec3(0.18, 0.3, 0.45));
    m.alb = cols[i]; m.rough = 0.6;
    vec3 q = p - HP[i]; q.xz = rot(HY[i])*q.xz; q.y -= 0.3; q /= (i == 1 ? 1.2 : 1.0);
    vec2 w = vec2(abs(q.z) < 0.43 ? q.z : q.x, q.y);
    float win = step(abs(fract(w.x*2.4) - 0.5), 0.17)*step(abs(w.y - 0.3), 0.08)*step(0.2, abs(n.y - 1.0));
    float door = step(abs(q.x), 0.07)*step(q.y, 0.2)*step(0.4, q.z);
    m.alb = mix(m.alb, vec3(0.05), win); m.emit = vec3(1.0, 0.62, 0.25)*win*2.2*uP[6];
    m.alb = mix(m.alb, vec3(0.2, 0.1, 0.05), door);
    temp = 0.72 + 0.28*win;
  } else if (id < 5.5){ m.alb = vec3(0.88, 0.9, 0.95); m.rough = 0.5; m.sss = 0.5; m.sssCol = vec3(0.6, 0.8, 1.0); temp = 0.45; }
  else if (id < 6.5){ m.alb = mix(vec3(0.03, 0.12, 0.06), vec3(0.85, 0.88, 0.92), smoothstep(0.55, 0.85, n.y + 0.3*fbm3(p*12.0, 2))); m.rough = 0.7; temp = 0.26; }
  else { m.alb = vec3(0.35, 0.15, 0.1); m.rough = 0.7; temp = 0.6; }
  if (temp >= 0.0 && p.x < uP[1]){
    float tt = temp*mix(0.55, 1.0, uP[2]) + 0.06*fbm3(p*6.0, 2);
    vec3 c = mix(coldPal(tt*1.6), iron(tt), smoothstep(0.25, 0.6, uP[2]) );
    m.alb = vec3(0.01); m.rough = 0.8; m.sss = 0.0; m.spec = 0.2; m.emit = c*0.95;
  }
  if (temp >= 0.0) m.emit += vec3(0.4, 1.0, 1.0)*smoothstep(0.025, 0.0, abs(p.x - uP[1]))*3.0*step(-3.9, uP[1])*step(uP[1], 3.9);
  return m;
}
vec4 volume(vec3 ro, vec3 rd, float tmax, float jit){
  if (uP[3] < 0.01) return vec4(0.0, 0.0, 0.0, 1.0);
  float y0 = 2.55, y1 = 3.25;
  if (abs(rd.y) < 1e-3) return vec4(0.0, 0.0, 0.0, 1.0);
  float ta = (y0 - ro.y)/rd.y, tb = (y1 - ro.y)/rd.y; float t0 = max(min(ta, tb), 0.0), t1 = min(max(ta, tb), tmax);
  if (t1 <= t0) return vec4(0.0, 0.0, 0.0, 1.0);
  const int N = 22; float dt = (t1 - t0)/float(N);
  vec3 col = vec3(0.0); float tr = 1.0;
  for (int i = 0; i < N; i++){
    vec3 p = ro + rd*(t0 + (float(i) + jit)*dt);
    float rr = length(p.xz); float edge = smoothstep(4.2, 2.6, rr);
    float h = (p.y - y0)/(y1 - y0);
    float n = fbm3(p*vec3(0.9, 1.6, 0.9) + vec3(uP[0]*0.06, 0.0, 0.0), 5);
    float dens = max(n - 0.62 + 0.42*uP[3], 0.0)*edge*smoothstep(0.0, 0.25, h)*smoothstep(1.0, 0.6, h)*9.0;
    if (dens > 0.0){
      vec3 c = vec3(0.3, 0.33, 0.42)*(0.5 + 0.8*h) + vec3(1.0, 0.45, 0.12)*uP[5]*(1.0 - h)*1.3;
      col += tr*c*dens*dt; tr *= exp(-dens*dt*1.6);
    }
  }
  return vec4(col, tr);
}
`;
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const AMB = RLKIT.accent, ICE = '#7fd3ff', HOT = '#ff6a2b';
function cam(pos, tgt, fov = 34, aper = 0.0, roll = 0) { return { pos, tgt, fov, aper, roll, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const P = (t, o = {}) => [t, o.th ?? -4, o.warm ?? 1, o.cloud ?? 0, o.frost ?? 0, o.glow ?? 0, o.win ?? 1, o.stars ?? 1];
// heat rays (2D wavy glowing lines from 3D sources)
const SRC = [[-0.95, 0.95, -0.35], [0.75, 1.2, -0.75], [0.35, 0.95, 0.85], [-0.3, 0.33, 0.35], [1.1, 0.33, 0.6], [-1.4, 0.36, -0.9], [0.2, 0.33, -1.6]];
function h1(x) { const s = Math.sin(x * 127.1) * 43758.5453; return s - Math.floor(s); }
function heatRays(ctx, t, t0, t1, o = {}) {
  const a = fade(t, t0, t1, 0.3); if (a <= 0) return;
  SRC.forEach((s, i) => {
    const ph = ((t - t0) * 0.7 + i * 0.37) % 1, top = o.top ?? 6, hit = o.bounce ? 2.55 : top;
    const pts = []; for (let j = 0; j <= 20; j++) { const y = lerp(s[1] + 0.05, hit, j / 20); pts.push(project([s[0] + 0.06 * Math.sin(y * 9 + t * 5 + i), y, s[2]])); }
    const col = o.col ?? HOT;
    glowLine(ctx, pts.map((p) => [p[0], p[1]]), Math.min(1, (t - t0 - i * 0.08) * 1.4), 4, col, { head: !o.bounce, alpha: a * 0.9 });
    if (o.bounce && t - t0 - i * 0.08 > 0.75) { const back = []; for (let j = 0; j <= 16; j++) { const y = lerp(2.5, s[1] + 0.25, j / 16); back.push(project([s[0] + 0.35 + 0.06 * Math.sin(y * 9 - t * 5 + i), y, s[2] + 0.2])); }
      glowLine(ctx, back.map((p) => [p[0], p[1]]), Math.min(1, (t - t0 - i * 0.08 - 0.75) * 1.5), 4, AMB, { head: true, alpha: a * 0.9 }); }
  });
}
RLKIT.under = (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, 'rgba(0,0,0,0.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 560);
  const b = ctx.createLinearGradient(0, 1380, 0, 1700); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(0.5, 'rgba(0,0,0,0.55)'); b.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = b; ctx.fillRect(0, 1380, W, 320);
};
function thermoHUD(ctx, t, t0, t1) {   // thermal-camera frame: corner marks, REC dot, scale bar
  const a = fade(t, t0, t1, 0.2); if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a * 0.9; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4;
  const m = 70, L = 70;
  for (const [x, y, sx, sy] of [[m, 560, 1, 1], [W - m, 560, -1, 1], [m, 1360, 1, -1], [W - m, 1360, -1, -1]]) { ctx.beginPath(); ctx.moveTo(x, y + sy * L); ctx.lineTo(x, y); ctx.lineTo(x + sx * L, y); ctx.stroke(); }
  ctx.fillStyle = '#ff3b3b'; if (Math.floor(t * 2) % 2 === 0) { ctx.beginPath(); ctx.arc(m + 22, 610, 10, 0, TAU); ctx.fill(); }
  shadowText(ctx, 'IR VIEW', m + 46, 610, 28, '#fff', { align: 'left', weight: 700, ls: '4px' });
  const g = ctx.createLinearGradient(W - m - 26, 1300, W - m - 26, 640); ['#10002a', '#6b0080', '#e8261a', '#ffa60d', '#fffbe0'].forEach((c, i) => g.addColorStop(i / 4, c));
  ctx.fillStyle = g; ctx.fillRect(W - m - 30, 660, 20, 620);
  shadowText(ctx, 'WARM', W - m - 40, 650, 28, '#fff', { align: 'right', weight: 700 }); shadowText(ctx, 'COLD', W - m - 40, 1290, 28, '#fff', { align: 'right', weight: 700 });
  ctx.restore();
}
const HOOK = (k) => cam(lerp3([0.4, 0.75, 6.4], [0.1, 0.95, 5.6], k), [0, 1.55, 0], 36, 0.02);
RLKIT.scenes.hook = {
  sfx(sc, S) { S('wind', 0.05, { gain: -6 }); S('chime', T('starry')); S('riser', T('coldest') - 0.3); },
  gl(sc, t, lt) { return { cam: HOOK(E(t, 0, sc.T.end)), P: P(t, { frost: E(t, 0.5, sc.T.end) }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, 0.05, T('after') - 0.1, 'COLDEST MORNINGS', W / 2, 300, 96, { col: ICE, stagger: 0.022 });
    kinetic(ctx, t, T('after') - 0.05, sc.T.end, 'CLEAR NIGHTS', W / 2, 300, 120, { stagger: 0.03 });
    title(ctx, t, T('starry') - 0.1, sc.T.end, '✦  ✦  ✦', W / 2, 410, 54, { col: '#fff' }); },
};
RLKIT.scenes.why = {
  sfx(sc, S) { S('scan', T('glows') - 0.4); S('ding', T('glows')); },
  gl(sc, t, lt) { const k = E(t, sc.T.at, sc.T.end + 1); return { cam: cam(lerp3([4.6, 3.4, 5.6], [4.0, 3.0, 5.0], k), [0, 0.6, 0], 36, 0.01), P: P(t, { th: lerp(-3, 3, E(t, T('glows') - 0.6, T('glows') + 0.5)), frost: 0.5 }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.05, T('Everything') - 0.1, "HERE'S WHY", W / 2, 300, 120, { bar: false });
    kinetic(ctx, t, T('Everything') - 0.05, sc.T.end, 'EVERYTHING GLOWS', W / 2, 300, 100, { col: AMB, stagger: 0.022 });
    thermoHUD(ctx, t, T('glows'), sc.T.end + 0.3); },
};
RLKIT.scenes.ir = {
  sfx(sc, S) { S('blip', T('invisible')); S('ding', T('infrared')); },
  gl(sc, t, lt) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam(lerp3([-2.6, 1.6, 3.6], [-2.2, 1.4, 3.0], k), [-0.7, 0.6, -0.3], 34, 0.02), P: P(t, { th: lerp(4, -4, E(t, sc.T.at + 0.1, T('With') - 0.1)) + 8 * E(t, T('invisible') - 0.2, T('invisible') + 0.4), frost: 0.5 }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.05, T('With') - 0.1, 'NOT VISIBLE LIGHT', W / 2, 300, 96, { stagger: 0.022 });
    kinetic(ctx, t, T('invisible') - 0.1, sc.T.end, 'INFRARED', W / 2, 300, 150, { col: HOT, stagger: 0.04 });
    thermoHUD(ctx, t, T('invisible'), sc.T.end + 0.3); },
};
RLKIT.scenes.all = {
  sfx(sc, S) { S('blip', T('ground')); S('blip', T('roads')); S('blip', T('house')); S('riser', T('All of') - 0.2); },
  gl(sc, t, lt) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam(lerp3([3.6, 2.4, 6.4], [2.6, 3.2, 6.8], k), [0, 1.1 + 0.6 * k, 0], 36, 0.0), P: P(t, { th: 4, frost: 0.5 }) }; },
  ui(ctx, sc, t) { thermoHUD(ctx, t, sc.T.at, sc.T.end + 0.3);
    pin3(ctx, t, T('ground') - 0.1, sc.T.end, [-1.6, 0.33, 0.0], 'ground', { dx: 60, dy: 220, below: true });
    pin3(ctx, t, T('roads') - 0.1, sc.T.end, [1.2, 0.3, 0.75], 'road', { dx: -40, dy: 240, below: true });
    pin3(ctx, t, T('house') - 0.1, sc.T.end, [0.35, 0.95, 0.85], 'house', { dx: 0, dy: -220 });
    heatRays(ctx, t, T('All of') - 0.1, sc.T.end + 0.3);
    kinetic(ctx, t, T('All of') - 0.05, sc.T.end, 'HEAT GOES UP', W / 2, 300, 120, { col: HOT, stagger: 0.03 }); },
};
RLKIT.scenes.clear = {
  sfx(sc, S) { S('blip', T('nothing')); S('whooshUp', T('straight out')); S('blip', T('space')); S('frost', T('keeps cooling')); },
  gl(sc, t, lt) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam(lerp3([-0.8, 1.5, 7.6], [0.8, 2.1, 8.2], k), [0, 1.85 + 0.3 * k, 0], 40, 0.0), P: P(t, { th: 4, warm: lerp(1, 0.05, E(t, T('nothing') - 0.2, sc.T.end - 0.3)), frost: 0.5 + 0.5 * k, stars: 1.3 }) }; },
  ui(ctx, sc, t) { thermoHUD(ctx, t, sc.T.at, sc.T.end + 0.3);
    kinetic(ctx, t, sc.T.at + 0.05, T('nothing') - 0.1, 'CLEAR NIGHT', W / 2, 300, 130, { col: ICE, stagger: 0.03 });
    kinetic(ctx, t, T('nothing') - 0.05, sc.T.end, 'NOTHING STOPS IT', W / 2, 300, 100, { stagger: 0.022 });
    heatRays(ctx, t, sc.T.at + 0.2, sc.T.end + 0.3, { top: 9 });
    const w = 1 - E(t, T('nothing') - 0.2, sc.T.end - 0.3); meter(ctx, t, T('nothing') - 0.2, sc.T.end + 0.2, W / 2, 450, 640, 0.15 + 0.6 * w, 'ground temp', { col: w > 0.5 ? HOT : ICE, col0: ICE, dur: 0.3 }); },
};
RLKIT.scenes.cloudy = {
  sfx(sc, S) { S('whoosh', sc.T.at + 0.2); S('thrum', T('clouds catch')); S('ding', T('back down')); },
  gl(sc, t, lt) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam(lerp3([4.4, 1.4, 6.6], [3.8, 1.2, 6.0], k), [0, 1.9, 0], 40, 0.0),
    P: P(t, { th: 4, warm: lerp(0.05, 0.7, E(t, T('back down') - 0.5, sc.T.end + 0.6)), cloud: E(t, sc.T.at, T('clouds catch')), glow: E(t, T('glow some') - 0.2, T('back down') + 0.3), stars: 1 - E(t, sc.T.at, T('clouds catch')) }) }; },
  ui(ctx, sc, t) { thermoHUD(ctx, t, sc.T.at, sc.T.end + 0.3);
    kinetic(ctx, t, sc.T.at + 0.05, T('clouds catch') - 0.1, 'CLOUDY NIGHT', W / 2, 300, 120, { col: '#cfd8e6', stagger: 0.03 });
    kinetic(ctx, t, T('clouds catch') - 0.05, sc.T.end, 'SENT BACK DOWN', W / 2, 300, 104, { col: AMB, stagger: 0.025 });
    heatRays(ctx, t, T('clouds catch') - 0.3, sc.T.end + 0.3, { bounce: true }); },
};
RLKIT.scenes.blanket = {
  sfx(sc, S) { S('chime', T('blanket')); S('drops', T('water drops')); },
  gl(sc, t, lt) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam(lerp3([2.6, 0.9, 5.0], [2.2, 1.0, 4.4], k), [0, 2.4, 0], 40, 0.0), P: P(t, { th: -4, cloud: 1, glow: 0.7, warm: 0.7, stars: 0 }) }; },
  ui(ctx, sc, t) { const a = fade(t, sc.T.at + 0.2, sc.T.end); if (a > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 70; i++) { const x = h1(i * 3.7) * W, y = 520 + h1(i * 5.1 + 2) * 620, tw = 0.5 + 0.5 * Math.sin(t * 6 + i * 1.7);
        ctx.globalAlpha = a * tw * 0.8; ctx.fillStyle = i % 3 ? '#cfe9ff' : '#ffd29a'; ctx.beginPath(); ctx.arc(x, y, 2.5 + 3 * h1(i * 9.3), 0, TAU); ctx.fill(); } ctx.restore(); }
    kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'A BLANKET', W / 2, 300, 130, { stagger: 0.035 }); kinetic(ctx, t, T('water drops') - 0.15, sc.T.end, 'OF WATER DROPS', W / 2, 430, 84, { col: ICE, stagger: 0.025 }); },
};
RLKIT.scenes.end = {
  sfx(sc, S) { S('chime', T('stars are')); S('stamp', T('jacket')); S('wind', T('wide open'), { gain: -8 }); },
  gl(sc, t, lt) { const k = E(t, sc.T.at, DURATION); return { cam: cam(lerp3([3.0, 2.4, 6.0], HOOK(0).pos, k), lerp3([0, 1.4, 0], HOOK(0).tgt, k), 36, 0.02), P: P(t, { cloud: 1 - E(t, sc.T.at, sc.T.at + 1.4), stars: E(t, sc.T.at + 0.4, sc.T.at + 1.6), frost: E(t, sc.T.at, sc.T.end) }) }; },
  ui(ctx, sc, t) { stamp(ctx, t, T('jacket') - 0.05, DURATION + 1, 'GRAB A JACKET', W / 2, 310, { size: 96, col: ICE, rot: -0.04 });
    kinetic(ctx, t, T('wide open') - 0.15, DURATION + 1, 'THE SKY IS WIDE OPEN', W / 2, 460, 70, { stagger: 0.02, bar: false }); },
};
