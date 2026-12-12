// Real kit: "What Killed 500 Penguins?" (shorts/penguin-mystery). Two sets in one shader:
//   uScene 0  Antarctic shore: overcast polar sky, wind-sculpted sparkling snow, Adélie penguins, snow-covered mounds
//   uScene 1  microscope: dark-field fluid with a few spiky virus particles and glowing rod bacteria
'use strict';
RLKIT.accent = '#5ccfff';
RLKIT.spp = 10;
RLKIT.expo = 1.0;
RLKIT.look = { bloom: 0.4, vig: 0.3, grain: 0.02, sat: 1.05 };

// soft scrims behind the top titles and the captions (snow is bright)
RLKIT.under = (ctx) => {
  ctx.save();
  let g = ctx.createLinearGradient(0, 0, 0, 640); g.addColorStop(0, 'rgba(0,10,20,0.42)'); g.addColorStop(1, 'rgba(0,10,20,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 640);
  g = ctx.createLinearGradient(0, H * 0.66, 0, H * 0.92); g.addColorStop(0, 'rgba(0,10,20,0)'); g.addColorStop(0.5, 'rgba(0,10,20,0.38)'); g.addColorStop(1, 'rgba(0,10,20,0)');
  ctx.fillStyle = g; ctx.fillRect(0, H * 0.66, W, H * 0.26);
  ctx.restore();
};
RLKIT.glsl = `
#define MAXT 70.0
#define STEPS 200
// uV[0..7] penguins (x, z, yaw, scale); uV[8..15] (waddle phase, flipper lift, head turn, -)
// scene 1: uV[0..3] viruses (x, y, z, radius)
// uP: 0 mound amount, 1 bacteria amount, 2 -, 3 -, 4 drift time, 5 bacteria glow, 6 sun, 7 snow sparkle
const int NLIGHT = 2;
const vec3 SUN = normalize(vec3(-0.65, 0.32, 0.55));
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  if (uScene == 0){
    if (i == 0){ L = SUN; col = vec3(2.2, 2.0, 1.8)*uP[6]; dist = 40.0; soft = 7.0; }
    else { L = normalize(vec3(0.5, 0.7, -0.6)); col = vec3(0.30, 0.40, 0.58); dist = 40.0; soft = 3.0; }
  } else {
    if (i == 0){ L = normalize(vec3(0.35, 0.8, 0.45)); col = vec3(1.3, 1.5, 1.7); dist = 30.0; soft = 6.0; }
    else { L = normalize(vec3(-0.6, -0.25, -0.75)); col = vec3(0.4, 1.3, 1.1); dist = 30.0; soft = 6.0; }
  }
}
vec3 ambient(vec3 n){
  if (uScene == 0) return mix(vec3(0.13,0.15,0.20), vec3(0.32,0.40,0.54), 0.5 + 0.5*n.y);
  return vec3(0.008,0.02,0.026);
}
vec3 env(vec3 d){
  if (uScene == 0){
    float y = d.y;
    vec3 c = mix(vec3(0.92,0.95,1.0)*1.05, vec3(0.30,0.40,0.56), smoothstep(0.0, 0.55, y));
    c += vec3(1.0,0.85,0.65)*pow(max(dot(d, SUN), 0.0), 24.0)*0.9 + vec3(1.0,0.9,0.75)*pow(max(dot(d, SUN), 0.0), 600.0)*6.0;
    // far icebergs and sea along the horizon
    float a = atan(d.x, -d.z);
    float bh = 0.045*smoothstep(0.42, 0.62, noise3(vec3(a*3.0, 0.0, 4.0)))*(0.6 + 0.4*noise3(vec3(a*25.0, 1.0, 0.0)));
    float sea = smoothstep(0.004, -0.004, y - 0.004);
    c = mix(c, vec3(0.80,0.88,0.97)*1.05, smoothstep(0.003, 0.0, y - bh)*step(0.004, bh)*(1.0 - sea));
    c = mix(c, vec3(0.10,0.15,0.20), sea);
    return c;
  }
  vec3 c = mix(vec3(0.002,0.008,0.012), vec3(0.01,0.035,0.045), smoothstep(-0.6, 0.8, d.y));
  for (int i = 0; i < 14; i++){
    float fi = float(i);
    vec3 bd = normalize(vec3(h1(fi*3.0)*2.0-1.0, h1(fi*3.0+1.0)*2.0-1.0, -1.2));
    c += vec3(0.25,0.9,0.75)*smoothstep(0.9975, 0.9985, dot(d, bd))*0.05*(0.3 + h1(fi + 40.0));
  }
  return c;
}
float sdEll(vec3 p, vec3 r){ float k0 = length(p/r), k1 = length(p/(r*r)); return k0*(k0 - 1.0)/k1; }
float sdCap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba)/dot(ba, ba), 0.0, 1.0); return length(pa - ba*h) - r; }
// ---- snow
float ground(vec3 p){
  float h = 0.07*fbm3(vec3(p.xz*0.32, 0.0), 4) + 0.012*noise3(vec3(p.xz*3.5, 1.0)) + 0.004*noise3(vec3(p.xz*14.0, 2.0));
  if (uP[0] > 0.0 && length(p.xz) < 14.0){
    vec2 c = floor(p.xz/0.9), f = p.xz - (c + 0.5)*0.9;
    float hs = h2(ivec2(c));
    vec2 o = (vec2(h2(ivec2(c) + ivec2(7,3)), h2(ivec2(c) + ivec2(1,9))) - 0.5)*0.3;
    float r = length((f - o)*vec2(1.0, 1.35));
    h += step(0.42, hs)*uP[0]*(0.09 + 0.05*h2(ivec2(c) + ivec2(5,5)))*smoothstep(0.3, 0.0, r);
  }
  return (p.y - h)*0.75;
}
// ---- Adélie penguin in local space (height ~0.75)
vec3 pLocal(vec3 p, int i){
  vec4 a = uV[i]; vec3 q = p - vec3(a.x, 0.015, a.y); q.xz = rot(a.z)*q.xz; return q/a.w;
}
float penguin(vec3 q, vec4 b){
  q.xy = rot(0.05*sin(b.x))*q.xy;
  float body = sdEll(q - vec3(0.0, 0.33, 0.0), vec3(0.17, 0.30, 0.155));
  vec3 hq = q - vec3(0.0, 0.64, 0.02); hq.xz = rot(b.z)*hq.xz;
  float head = sdEll(hq - vec3(0.0, 0.02, 0.0), vec3(0.10, 0.105, 0.105));
  float d = smin(body, head, 0.08);
  float beak = sdEll(hq - vec3(0.0, 0.005, 0.115), vec3(0.022, 0.02, 0.055));
  d = smin(d, beak, 0.012);
  vec3 fq = q; fq.x = abs(fq.x); fq -= vec3(0.15, 0.50, 0.0);
  fq.xy = rot(-0.18 - 0.6*b.y)*fq.xy;
  d = smin(d, sdEll(fq - vec3(0.0, -0.15, 0.0), vec3(0.022, 0.16, 0.06)), 0.02);
  vec3 ft = q; ft.x = abs(ft.x);
  d = min(d, sdEll(ft - vec3(0.065, 0.012, 0.06), vec3(0.04, 0.014, 0.07)));
  d = smin(d, sdEll(q - vec3(0.0, 0.07, -0.13), vec3(0.06, 0.025, 0.08)), 0.03);   // tail
  return d;
}
// ---- microscope
float bacteria(vec3 p){
  if (uP[1] <= 0.0) return 1e5;
  if (length(p) > 5.0) return length(p) - 4.6;
  vec3 c = floor(p/0.9), f = p - (c + 0.5)*0.9;
  ivec3 ic = ivec3(c);
  float hs = h3(ic);
  if (hs > uP[1]) return 0.4;
  vec3 ax = normalize(vec3(h3(ic + ivec3(3,1,7)), h3(ic + ivec3(9,2,4)), h3(ic + ivec3(5,8,1))) - 0.5);
  float tw = uP[4]*(0.3 + 0.5*h3(ic + ivec3(2,2,2)));
  ax.xz = rot(tw)*ax.xz; ax.xy = rot(tw*0.7)*ax.xy;
  vec3 o = (vec3(h3(ic + ivec3(4,4,1)), h3(ic + ivec3(6,1,3)), h3(ic + ivec3(1,5,6))) - 0.5)*0.12;
  float L = 0.16 + 0.06*h3(ic + ivec3(7,7,7));
  return min(sdCap(f - o, -ax*L, ax*L, 0.075), 0.45);
}
float virus(vec3 p, vec4 v){
  if (v.w <= 0.0) return 1e5;
  vec3 q = p - v.xyz; float r = v.w;
  float d = length(q) - r;
  if (d > r*0.6) return d - r*0.25;
  vec3 n = normalize(q); q.xz = rot(uP[4]*0.3)*q.xz;
  float sp = pow(max(0.0, sin(n.x*9.0 + 1.0)*sin(n.y*9.0)*sin(n.z*9.0 + 2.0)), 0.25);
  return (d - r*0.22*sp)*0.6;
}
vec2 map(vec3 p){
  if (uScene == 0){
    vec2 r = vec2(ground(p), 1.0);
    for (int i = 0; i < 8; i++){
      if (uV[i].w <= 0.0) continue;
      vec3 q = pLocal(p, i);
      if (length(q - vec3(0.0, 0.38, 0.0)) > 0.75){ r.x = min(r.x, (length(q - vec3(0.0, 0.38, 0.0)) - 0.6)*uV[i].w); continue; }
      float d = penguin(q, uV[8 + i])*uV[i].w;
      if (d < r.x) r = vec2(d, 10.0 + float(i));
    }
    return r;
  }
  vec2 r = vec2(bacteria(p), 2.0);
  for (int i = 0; i < 4; i++){ float d = virus(p, uV[i]); if (d < r.x) r = vec2(d, 3.0); }
  return r;
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (id < 1.5){
    m.alb = vec3(0.86, 0.9, 0.96); m.rough = 0.55; m.sss = 0.45; m.sssCol = vec3(0.55, 0.75, 1.0);
    float g = noise3(p*90.0 + vec3(0.0, 0.0, floor(uTime*0.0)));
    m.emit = vec3(1.0)*pow(g, 28.0)*6.0*uP[7]*max(dot(reflect(rd, n), SUN), 0.0);
  } else if (id < 2.5){
    m.alb = vec3(0.35, 0.85, 0.62); m.rough = 0.25; m.sss = 0.9; m.sssCol = vec3(0.4, 1.0, 0.7); m.spec = 0.7;
    m.emit = vec3(0.12, 0.55, 0.36)*uP[5]*(0.6 + 0.4*fbm3(p*12.0, 2));
  } else if (id < 3.5){
    m.alb = vec3(0.85, 0.25, 0.32); m.rough = 0.35; m.sss = 0.6; m.sssCol = vec3(1.0, 0.4, 0.5);
    m.emit = vec3(0.5, 0.08, 0.12)*0.3;
  } else {
    int i = int(id - 10.0 + 0.5);
    vec3 q = pLocal(p, i); vec4 b = uV[8 + i];
    q.xy = rot(0.05*sin(b.x))*q.xy;
    vec3 hq = q - vec3(0.0, 0.64, 0.02); hq.xz = rot(b.z)*hq.xz;
    float feather = fbm3(q*60.0, 2);
    float white = smoothstep(0.0, 0.025, q.z - 0.02 + 0.10*smoothstep(0.42, 0.12, q.y))*smoothstep(0.565, 0.535, q.y)*step(abs(q.x), 0.155);
    m.alb = mix(vec3(0.018, 0.02, 0.026), vec3(0.88, 0.88, 0.86), white)*(0.9 + 0.2*feather);
    m.rough = mix(0.42, 0.62, white); m.sss = 0.25*white; m.sssCol = vec3(1.0, 0.95, 0.9);
    vec3 eq = hq; eq.x = abs(eq.x); eq -= vec3(0.055, 0.045, 0.07);
    float er = length(eq);
    if (er < 0.026){ m.alb = vec3(0.9); m.rough = 0.5; }
    if (er < 0.012){ m.alb = vec3(0.01); m.rough = 0.08; }
    if (sdEll(hq - vec3(0.0, 0.005, 0.115), vec3(0.022, 0.02, 0.055)) < 0.003 && hq.z > 0.1){ m.alb = mix(vec3(0.015), vec3(0.22, 0.06, 0.04), 0.5*smoothstep(0.13, 0.105, hq.z)); m.rough = 0.3; m.sss = 0.0; }
    if (q.y < 0.03){ m.alb = vec3(0.85, 0.5, 0.52); m.rough = 0.5; m.sss = 0.4; m.sssCol = vec3(1.0, 0.5, 0.5); }
  }
  return m;
}
`;

const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
// penguins: { x, z, yaw, s, ph, fl, look }
function PV(list, t) {
  const v = []; for (let i = 0; i < 8; i++) { const p = list[i]; v[i] = p ? [p.x, p.z, p.yaw ?? 0, p.s ?? 1] : [0, 0, 0, 0];
    v[8 + i] = p ? [(p.ph ?? i * 1.7) + t * (p.w ?? 2.2), p.fl ?? 0.15 + 0.1 * Math.sin(t * 1.3 + i), p.look ?? 0.25 * Math.sin(t * 0.7 + i * 2.1), 0] : [0, 0, 0, 0]; }
  return v;
}
const COLONY = [
  { x: 0, z: 0, yaw: 0.2 }, { x: -0.75, z: -0.6, yaw: 0.8 }, { x: 0.8, z: -0.9, yaw: -0.6 }, { x: -1.6, z: -1.8, yaw: 0.3 },
  { x: 1.7, z: -2.2, yaw: -0.2 }, { x: 0.25, z: -2.6, yaw: 1.4 }, { x: -2.5, z: -3.4, yaw: -0.9 }, { x: 2.6, z: -3.8, yaw: 0.5 }];
function cam(pos, tgt, fov = 34, aper = 0.02) { return { pos, tgt, fov, aper, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const P = (o = {}) => [o.mounds ?? 0, o.bac ?? 0, 0, 0, o.drift ?? 0, o.glow ?? 0, o.sun ?? 1, o.spark ?? 1];

// ---- overlay helpers
function suspectCard(ctx, t, t0, t1, x, y) {
  const a = fade(t, t0, t1); if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; const k = ease.out(clamp(inv(t0, t0 + 0.5, t)));
  ctx.translate(x, y + (1 - k) * 60); ctx.rotate(-0.03);
  card(ctx, 0, 0, 760, 330, 1, { fill: 'rgba(245,240,228,0.95)', stroke: 'rgba(0,0,0,0.2)', r: 10 });
  shadowText(ctx, 'SUSPECT #1', -330, -110, 34, '#b3261e', { align: 'left', weight: 800, ls: '4px' });
  ctx.shadowBlur = 0;
  font(ctx, 82, 800); ctx.fillStyle = '#1b1b1b'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('BIRD FLU', -330, -10);
  font(ctx, 36, 600); ctx.fillStyle = '#444'; ctx.fillText('just reached Antarctica', -330, 80);
  ctx.restore();
}
function meter(ctx, t, t0, t1, x, y, level, label) {
  const a = fade(t, t0, t1); if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; card(ctx, x, y, 760, 250, 1);
  shadowText(ctx, label, x - 330, y - 70, 32, '#cfe8f2', { align: 'left', weight: 600, ls: '4px' });
  const k = ease.out(clamp(inv(t0 + 0.3, t0 + 1.4, t))) * level;
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.beginPath(); ctx.roundRect(x - 330, y - 10, 660, 44, 22); ctx.fill();
  ctx.fillStyle = '#ff6b6b'; ctx.beginPath(); ctx.roundRect(x - 330, y - 10, Math.max(44, 660 * k), 44, 22); ctx.fill();
  shadowText(ctx, 'LOW', x + 330, y + 80, 40, '#ff8a8a', { align: 'right', weight: 800 });
  shadowText(ctx, 'HIGH', x - 330, y + 80, 28, '#8aa0aa', { align: 'left', weight: 600 });
  ctx.restore();
}
function reticle(ctx, t, t0, t1, mag) {
  const a = fade(t, t0, t1); if (a <= 0) return;
  const cx = W / 2, cy = H * 0.43, R = 470 + 30 * (1 - ease.out(clamp(inv(t0, t0 + 0.8, t))));
  ctx.save(); ctx.globalAlpha *= a * 0.75; ctx.strokeStyle = '#bff3ff'; ctx.lineWidth = 3; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 8;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke();
  for (let i = 0; i < 60; i++) { const an = (i / 60) * TAU, l = i % 5 ? 14 : 30; ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * R, cy + Math.sin(an) * R); ctx.lineTo(cx + Math.cos(an) * (R - l), cy + Math.sin(an) * (R - l)); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(cx - 40, cy); ctx.lineTo(cx + 40, cy); ctx.moveTo(cx, cy - 40); ctx.lineTo(cx, cy + 40); ctx.stroke();
  ctx.restore();
  title(ctx, t, t0 + 0.2, t1, mag, cx + R - 60, cy + R - 20, 44, { col: '#bff3ff' });
}

// ---------------------------------------------------------------- scenes
RLKIT.scenes.hook = {
  sfx(sc, S) { S('riser', T('mystery') - 0.6); S('stamp', T('mystery')); },
  gl(sc, t, lt) { const k = ease.out(clamp(lt / 6));
    return { cam: cam([0.4 - 0.6 * k, 0.55, 4.6 - 1.0 * k], [0, 0.42, -0.6]), P: P(), V: PV(COLONY, t), id: 0 }; },
  ui(ctx, sc, t) {
    title(ctx, t, 0.2, sc.T.end + 0.3, 'ANTARCTICA', W / 2, 280, 104, { ls: '10px' });
    title(ctx, t, 0.6, sc.T.end + 0.3, 'Danger Islands', W / 2, 390, 46, { col: RLKIT.accent });
    title(ctx, t, T('mystery') - 0.1, sc.T.end + 0.3, 'A MYSTERY', W / 2, 1130, 92, { col: '#fff', ls: '6px' });
  },
};
RLKIT.scenes.beach = {
  sfx(sc, S) { S('stamp', T('five hundred')); S('whooshDown', T('hidden') - 0.2); },
  gl(sc, t, lt) { const k = ease.inOut(clamp(lt / 6));
    return { cam: cam([-2.5 + 3.2 * k, 1.5, 3.4], [0.3, 0.0, -1.2], 38, 0.03), P: P({ mounds: 1 }), V: PV([{ x: 1.6, z: -2.4, yaw: -0.8 }], t), id: 0 }; },
  ui(ctx, sc, t) {
    const n = Math.round(500 * ease.out(clamp(inv(T('five hundred') - 0.3, T('five hundred') + 0.6, t))));
    title(ctx, t, T('five hundred') - 0.3, sc.T.end + 0.3, n + (n >= 500 ? '+' : ''), W / 2, 330, 190, { col: '#fff' });
    title(ctx, t, T('dead') - 0.1, sc.T.end + 0.3, 'dead penguins', W / 2, 480, 60, { col: '#ffffff' });
    callout(ctx, t, T('hidden') - 0.1, sc.T.end + 0.3, 'under the snow', 300, 760, 520, 980, { size: 40 });
  },
};
RLKIT.scenes.flu = {
  sfx(sc, S) { S('stamp', T('bird flu')); S('blip', T('just arrived')); },
  gl(sc, t, lt) { const k = ease.out(clamp(lt / 5));
    return { cam: cam([0.9 - 0.3 * k, 0.5, 2.3 - 0.4 * k], [0, 0.45, 0], 32, 0.03), P: P(), V: PV([{ x: 0, z: 0, yaw: 0.45, look: 0.5 }, { x: -1.0, z: -1.4, yaw: 0.8 }, { x: 1.1, z: -2.2, yaw: -0.4 }], t), id: 0 }; },
  ui(ctx, sc, t) { suspectCard(ctx, t, T('bird flu') - 0.2, sc.T.end + 0.3, W / 2, 380); },
};
RLKIT.scenes.tests = {
  sfx(sc, S) { S('buzz', T('weird')); S('blip', T('tiny')); S('stamp', T('Not enough')); },
  gl(sc, t, lt) { const k = ease.out(clamp(lt / 7));
    return { cam: cam([0, 0.0, 4.6 - 0.8 * k], [0, 0.15, 0], 36, 0.03), P: P({ drift: t, sun: 0 }), V: [[0.0, -0.15, 0, 0.42], [1.5, 1.3, -2.5, 0.22], [-1.6, -1.4, -3.5, 0.2], [0, 0, 0, 0]], id: 1 }; },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.2, sc.T.end + 0.3, 'THE TESTS', W / 2, 270, 86, { ls: '8px' });
    meter(ctx, t, T('tiny') - 0.2, sc.T.end + 0.3, W / 2, 470, 0.08, 'BIRD FLU VIRUS');
    title(ctx, t, T('Not enough') - 0.1, sc.T.end + 0.3, 'NOT ENOUGH TO KILL', W / 2, 1180, 64, { col: '#ff8a8a', ls: '3px' });
  },
};
RLKIT.scenes.micro = {
  sfx(sc, S) { S('riser', T('there it was') - 0.6); S('ding', T('there it was')); },
  gl(sc, t, lt) { const k = ease.inOut(clamp(lt / 4));
    return { cam: cam([0, 0.1, 8 - 3.2 * k], [0, 0, 0], 36, 0.035), P: P({ drift: t, bac: 0.12 * E(t, sc.T.at, sc.T.at + 1.0) + 0.3 * E(t, T('there it was') - 0.4, T('there it was') + 0.8), glow: 1, sun: 0 }), V: [[1.3, -0.9, -1.0, 0.24], [0, 0, 0, 0]], id: 1 }; },
  ui(ctx, sc, t) { reticle(ctx, t, sc.T.at + 0.1, sc.T.end + 0.3, 'x1000'); title(ctx, t, T('Not a virus') - 0.1, sc.T.end + 0.3, 'NOT A VIRUS', W / 2, 260, 80, { col: '#ff8a8a', ls: '4px' }); },
};
RLKIT.scenes.cholera = {
  sfx(sc, S) { S('stamp', T('Bacteria')); S('stamp', T('avian cholera')); },
  gl(sc, t, lt) {
    return { cam: cam([0.6 * Math.sin(lt * 0.25), 0.2, 5.0 - 0.4 * lt / 4], [0, 0, 0], 36, 0.035), P: P({ drift: t, bac: 0.5, glow: 1.4, sun: 0 }), V: [[0, 0, 0, 0]], id: 1 }; },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.3, 'BACTERIA', W / 2, 300, 130, { col: '#8dffc4', ls: '6px' });
    stamp(ctx, t, T('avian cholera'), sc.T.end + 0.3, 'AVIAN CHOLERA', W / 2, 1130, { size: 74, col: '#ffd166', rot: -0.05 });
  },
};
RLKIT.scenes.outro = {
  sfx(sc, S) { S('stamp', T('twenty five')); },
  gl(sc, t, lt) { const k = ease.out(clamp(lt / 6));
    return { cam: cam([0.8 * k, 1.0 + 0.6 * k, 3.6 + 1.6 * k], [0, 0.35, -1.0], 36, 0.02), P: P({ mounds: 0.6, sun: 0.85 }), V: PV(COLONY.slice(0, 5), t), id: 0 }; },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.2, DURATION + 1, 'NOBODY HAD CHECKED', W / 2, 270, 66, { ls: '4px' });
    title(ctx, t, T('twenty five') - 0.1, DURATION + 1, '25 YEARS', W / 2, 410, 150, { col: RLKIT.accent });
  },
};
