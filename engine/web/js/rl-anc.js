// Real kit: "How Noise-Cancelling Headphones Erase Sound" (shorts/noise-cancel). Generic over-ear headphones on a black
// stand over polished concrete: slate-blue matte cups, brushed aluminium outer plates with microphone grilles, steel
// sliders and yokes, stitched leather cushions and headband. The right cup peels open from the outside (uP[1] = cut
// depth): first the circuit board with the noise-cancelling chip, then the speaker cone (which can vibrate).
// The sound waves themselves are 2D overlays (noise red, flipped wave blue, the sum white).
'use strict';
RLKIT.accent = '#7fd4ff';
RLKIT.spp = 12;
RLKIT.expo = 1.5;
RLKIT.shutter = 0.5;
RLKIT.look = { bloom: 0.42, vig: 0.28, grain: 0.016, sat: 1.05, fill: 7.0, backdrop: [0.26, 0.29, 0.35] };
RLKIT.glsl = `
#define MAXT 40.0
#define STEPS 220
// uP: 0 time, 1 right-cup cut depth (>= 0.45 closed), 2 cone push, 3 mic glow, 4 chip glow, 5 cushion squish, 6 spin (yaw)
const vec3 CL = vec3(-0.85, 1.3, 0.0), CR = vec3(0.85, 1.3, 0.0);
const int NLIGHT = 3;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  if (i == 0){ L = normalize(vec3(-0.55, 0.75, 0.6)); col = vec3(3.2, 3.1, 2.95); dist = 30.0; soft = 18.0; }
  else if (i == 1){ L = normalize(vec3(0.8, 0.45, -0.5)); col = vec3(1.6, 1.85, 2.3); dist = 30.0; soft = 14.0; }
  else { L = normalize(vec3(0.6, 0.25, 0.85)); col = vec3(0.55, 0.6, 0.7); dist = 30.0; soft = 10.0; }
}
vec3 ambient(vec3 n){ return vec3(0.03, 0.033, 0.04)*(0.6 + 0.4*n.y); }
vec3 env(vec3 d){
  vec3 c = vec3(0.006, 0.007, 0.01) + vec3(0.02, 0.022, 0.03)*smoothstep(-0.1, 0.6, d.y);
  if (BOUNCE == 1){
    c += vec3(2.6)*smoothstep(0.86, 0.9, dot(d, normalize(vec3(-0.4, 0.85, 0.35))));
    c += vec3(2.0, 2.1, 2.3)*smoothstep(0.035, 0.0, abs(d.y - 0.25))*smoothstep(0.2, 0.6, d.x);
    c += vec3(1.2)*smoothstep(0.035, 0.0, abs(d.y - 0.12))*smoothstep(-0.2, -0.6, d.x);
  }
  return c;
}
// cup-local frame: x = depth outwards from the ear (0 at the cushion face), y up, z forward
vec3 cupL(vec3 p, vec3 C, float s){ vec3 u = p - C; return vec3(s*u.x, u.y, u.z); }
float cupSolid(vec3 u){ vec3 q = vec3(u.y, u.x - 0.2, u.z); vec2 d = vec2(length(q.xz) - 0.55 + 0.08, abs(q.y) - 0.2 + 0.08); return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)) - 0.08; }
float cushion(vec3 u){ float sq = 1.0 - 0.25*uP[5]; return (length(vec2(length(u.yz) - 0.4, (u.x + 0.04)/sq*1.35)) - 0.13)*0.7*sq; }
float yoke(vec3 u){ float r = length(u.yz); vec2 e = abs(vec2(r - 0.6, u.x - 0.2)) - vec2(0.025, 0.04); float d = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - 0.01; return max(d, -u.y - 0.05); }
vec2 cup(vec3 p, vec3 C, float s, bool open){
  vec3 u = cupL(p, C, s);
  float cs = cupSolid(u);
  float cut = open ? uP[1] : 1.0;
  vec2 res = vec2(1e3, 0.0);
  if (cut < 0.45){
    float sh = max(abs(cs) - 0.025, u.x - cut);
    res = opU(res, vec2(sh, 1.0));
    // circuit board with the chip (outer side) and the speaker driver (ear side)
    float pcb = max(sdBox(u - vec3(0.3, 0.0, 0.0), vec3(0.012, 0.3, 0.32)), u.x - cut);
    res = opU(res, vec2(pcb, 9.0));
    float chip = max(sdBox(u - vec3(0.322, 0.04, -0.02), vec3(0.012, 0.09, 0.09)) - 0.005, u.x - cut);
    res = opU(res, vec2(chip, 10.0));
    float r = length(u.yz);
    float depth = 0.04 + 0.1*min(r/0.38, 1.0) + uP[2]*(1.0 - smoothstep(0.0, 0.38, r));
    float cone = max(abs(u.x - depth) - 0.006, r - 0.38)*0.7;
    res = opU(res, vec2(max(cone, u.x - cut), 11.0));
    float mag = max(sdCyl(vec3(u.y, u.x - 0.17, u.z), 0.14, 0.05), u.x - cut);
    float rim = max(length(vec2(r - 0.39, u.x - 0.14)) - 0.022, u.x - cut);
    res = opU(res, vec2(min(mag, rim), 12.0));
  } else res = opU(res, vec2(cs, 1.0));
  res = opU(res, vec2(cushion(u), 2.0));
  res = opU(res, vec2(yoke(u), 3.0));
  return res;
}
vec2 map(vec3 p){
  vec2 res = vec2(p.y, 6.0);
  vec3 q = p - vec3(0.0, 0.0, 0.0); q.xz = rot(uP[6])*q.xz;
  float bnd = sdBox(q - vec3(0.0, 1.55, 0.0), vec3(1.45, 1.2, 0.7));
  if (bnd < 0.2){
    res = opU(res, cup(q, CL, -1.0, false));
    res = opU(res, cup(q, CR, 1.0, true));
    // headband: aluminium arc + leather pad underneath
    vec2 bp = q.xy - vec2(0.0, 1.55); float ang = abs(atan(bp.x, bp.y));
    float br = length(bp);
    vec2 e = abs(vec2(br - 1.02, q.z)) - vec2(0.022, 0.13);
    float band = max(length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - 0.008, -bp.y + 0.33);
    res = opU(res, vec2(band, 3.0));
    float pad = max((length(vec2(br - 0.95, q.z*0.55)) - 0.06), max(-bp.y + 0.45, ang - 1.05));
    res = opU(res, vec2(pad, 4.0));
    // sliders from the band ends down to the yokes
    for (int i = 0; i < 2; i++){ float s = i == 0 ? -1.0 : 1.0;
      float sl = sdBox(q - vec3(s*1.02, 2.0, 0.0), vec3(0.02, 0.12, 0.05)) - 0.006; res = opU(res, vec2(sl, 3.0)); }
  } else res = opU(res, vec2(bnd, 1.0));
  // stand: weighted base, pole, cradle under the band
  float st = sdRCyl(p - vec3(0.0, 0.03, 0.0), 0.5, 0.03, 0.02);
  st = min(st, sdCyl(p - vec3(0.0, 1.25, 0.0), 0.045, 1.22));
  st = min(st, sdBox(p - vec3(0.0, 2.48, 0.0), vec3(0.22, 0.02, 0.12)) - 0.02);
  res = opU(res, vec2(st, 7.0));
  return res;
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  vec3 q = p; q.xz = rot(uP[6])*q.xz;
  if (id < 1.5){                                               // cup shell: matte slate blue, aluminium outer plate, mic grilles
    float s = sign(q.x); vec3 u = cupL(q, s < 0.0 ? CL : CR, s);
    m.alb = vec3(0.2, 0.24, 0.31)*(0.92 + 0.1*noise3(q*60.0)); m.rough = 0.48; m.spec = 0.8;
    if (u.x > 0.36){                                           // outer plate: circular brushed aluminium
      float r = length(u.yz); m.alb = vec3(0.66, 0.68, 0.71)*(0.92 + 0.08*noise3(vec3(r*300.0, 0.0, 0.0))); m.metal = 0.85; m.rough = 0.22;
      m.alb *= 1.0 - 0.6*smoothstep(0.012, 0.0, abs(r - 0.4));                       // chamfer line
      for (int k = 0; k < 2; k++){                              // two mic grilles (top front, bottom back)
        vec2 mc = k == 0 ? vec2(0.3, 0.2) : vec2(-0.28, -0.22); vec2 g = u.yz - mc;
        if (length(g) < 0.075){ vec2 c = fract(g*55.0) - 0.5; float hole = smoothstep(0.3, 0.22, length(c));
          m.alb = mix(vec3(0.03), m.alb*0.5, 1.0 - hole); m.metal = 0.3; m.emit = vec3(0.3, 0.8, 1.0)*hole*uP[3]*1.6; }
      }
    }
    if (u.x < 0.3 && abs(n.x) < 0.8 && uP[1] < 0.45 && s > 0.0 && abs(u.x - uP[1]) < 0.004) m.alb = vec3(0.5, 0.55, 0.62);
  } else if (id < 2.5 || (id > 3.5 && id < 4.5)){            // leather: grain + stitching
    m.alb = vec3(0.035, 0.035, 0.04)*(0.85 + 0.3*fbm3(q*45.0, 3)); m.rough = 0.42 + 0.15*noise3(q*90.0); m.spec = 0.9;
    if (id < 2.5){ float s = sign(q.x); vec3 u = cupL(q, s < 0.0 ? CL : CR, s);
      float st = smoothstep(0.006, 0.0, abs(length(u.yz) - 0.3))*step(0.5, fract(atan(u.y, u.z)*24.0)); m.alb = mix(m.alb, vec3(0.3), st*0.7); }
  } else if (id < 3.5){ m.alb = vec3(0.75, 0.76, 0.78); m.metal = 0.85; m.rough = 0.2; }        // aluminium / steel
  else if (id < 6.5){                                          // polished concrete
    float g = fbm3(p*vec3(1.5, 1.0, 1.5), 4); m.alb = vec3(0.24, 0.245, 0.25)*(0.8 + 0.4*g); m.rough = 0.22 + 0.2*fbm3(p*6.0, 3); m.spec = 0.85;
  } else if (id < 7.5){ m.alb = vec3(0.03); m.rough = 0.3; }  // stand
  else if (id < 9.5){                                          // circuit board: green with gold traces
    float s = sign(q.x); vec3 u = cupL(q, s < 0.0 ? CL : CR, s);
    m.alb = vec3(0.03, 0.22, 0.1); m.rough = 0.35;
    float tr = step(0.85, fract(u.y*18.0 + step(0.5, fract(u.z*7.0))*0.5))*step(fract(u.z*7.0 + 0.2), 0.7);
    tr = max(tr, step(0.88, fract(u.z*20.0))*step(abs(u.y), 0.12));
    m.alb = mix(m.alb, vec3(0.85, 0.62, 0.25), tr); m.metal = tr*0.9; m.rough = mix(0.35, 0.2, tr);
    m.emit = vec3(0.9, 0.7, 0.3)*tr*uP[4]*0.5;
  } else if (id < 10.5){ m.alb = vec3(0.02); m.rough = 0.25; m.emit = vec3(0.3, 0.8, 1.0)*uP[4]*0.35; }  // chip
  else if (id < 11.5){ m.alb = vec3(0.12, 0.12, 0.13); m.rough = 0.55; float s = sign(q.x); vec3 u = cupL(q, s < 0.0 ? CL : CR, s);
    m.alb *= 0.85 + 0.25*smoothstep(0.3, 0.5, fract(length(u.yz)*28.0)); }                        // speaker cone, ribbed
  else { m.alb = vec3(0.7, 0.7, 0.72); m.metal = 0.9; m.rough = 0.3; }                          // magnet + frame
  return m;
}
`;
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const ACCENT = RLKIT.accent, RED = '#ff5a4f', BLUE = '#7fd4ff';
function cam(pos, tgt, fov = 34, aper = 0.0, roll = 0) { return { pos, tgt, fov, aper, roll, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const orb = (a, d, y, c = [0, 0, 0]) => [c[0] + d * Math.sin(a), y, c[2] + d * Math.cos(a)];
// P: time, cut depth, cone push, mic glow, chip glow, squish, yaw
const P = (t, o = {}) => [t, o.cut ?? 1, o.cone ?? 0, o.mic ?? 0, o.chip ?? 0, o.squish ?? 0, o.yaw ?? 0];

// ---- 2D sound waves
const noiseW = (x, t) => 0.55 * Math.sin(x * 0.021 - t * 6) + 0.3 * Math.sin(x * 0.049 - t * 9.3 + 1) + 0.2 * Math.sin(x * 0.011 - t * 3.1 + 2);
const humW = (x, t) => Math.sin(x * 0.016 - t * 5);
const voiceW = (x, t) => { const g = Math.max(0, Math.sin(x * 0.006 - t * 2.3)) ** 6; return (0.7 * Math.sin(x * 0.09 - t * 21) + 0.4 * Math.sin(x * 0.17 - t * 33 + 1)) * (0.15 + 1.6 * g); };
function wave(ctx, f, y, amp, col, o = {}) {
  const x0 = o.x0 ?? 90, x1 = o.x1 ?? W - 90, a = o.alpha ?? 1; if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = col; ctx.lineWidth = o.w ?? 9; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.shadowColor = col; ctx.shadowBlur = o.blur ?? 22;
  ctx.beginPath(); for (let x = x0; x <= x1; x += 4) { const e = Math.min(1, (x - x0) / 80, (x1 - x) / 80); const yy = y + amp * f(x) * e; x === x0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy); } ctx.stroke(); ctx.restore();
}
function panel(ctx, y, h, a) { if (a <= 0.01) return; ctx.save(); ctx.globalAlpha *= a * 0.6; ctx.fillStyle = '#05080d'; const r = 40, x = 50, w = W - 100;
  ctx.beginPath(); ctx.roundRect(x, y - h / 2, w, h, r); ctx.fill(); ctx.restore(); }
function tag(ctx, t, t0, t1, s, x, y, col, size = 52) { const a = fade(t, t0, t1, 0.2); if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; shadowText(ctx, s, x, y, size, col, { weight: 800, ls: '3px' }); ctx.restore(); }

RLKIT.under = (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 560);
  const b = ctx.createLinearGradient(0, 1380, 0, 1700); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(0.5, 'rgba(0,0,0,0.55)'); b.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = b; ctx.fillRect(0, 1380, W, 320);
};
const HOOK0 = cam(orb(0.55, 8.4, 2.4), [0.0, 1.55, 0], 34);
RLKIT.scenes.hook = {
  sfx(sc, S) { S('hum', 0.1, { gain: -6 }); S('wave', T('adding')); S('silence', T('disappear') + 0.1); },
  gl(sc, t) { const k = E(t, 0, sc.T.end); return { cam: cam(orb(lerp(0.55, 0.35, k), lerp(8.4, 6.6, k), lerp(2.4, 2.1, k)), lerp3(HOOK0.tgt, [0.0, 1.6, 0], k), 34, 0.012), P: P(t, { yaw: 0.25 - 0.25 * k }) }; },
  ui(ctx, sc, t) {
    const pa = fade(t, 0.1, sc.T.end, 0.3); panel(ctx, 1150, 260, pa);
    const anti = E(t, T('adding') - 0.1, T('adding') + 0.5), gone = E(t, T('sound') - 0.2, T('sound') + 0.6);
    wave(ctx, (x) => noiseW(x, t) * (1 - gone), 1150, 85, RED, { alpha: pa });
    wave(ctx, (x) => -noiseW(x, t), 1150, 85 * anti, BLUE, { alpha: pa * anti * (1 - gone) });
    kinetic(ctx, t, 0.05, sc.T.end, 'MORE SOUND', W / 2, 270, 130, { bar: false });
    kinetic(ctx, t, T('adding') - 0.1, sc.T.end, '= SILENCE?', W / 2, 410, 130, { col: ACCENT });
  },
};
RLKIT.scenes.wave = {
  sfx(sc, S) { S('wave', sc.T.at + 0.1); S('blip', T('pushing')); S('blip', T('pulling')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam(orb(0.1 + 0.15 * k, 6.0, 1.9), [0.0, 1.5, 0], 34, 0.06), P: P(t) }; },
  ui(ctx, sc, t) {
    const a = fade(t, sc.T.at + 0.05, sc.T.end, 0.3); panel(ctx, 1020, 420, a);
    wave(ctx, (x) => humW(x, t * 0.5), 1020, 130, RED, { alpha: a, w: 11 });
    tag(ctx, t, T('pushing') - 0.1, sc.T.end, 'PUSH', 300, 860, RED); tag(ctx, t, T('pulling') - 0.1, sc.T.end, 'PULL', 780, 1210, BLUE);
    kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'SOUND = A WAVE', W / 2, 300, 110, { hi: [8, 9, 10, 11, 12, 13], stagger: 0.025 });
  },
};
RLKIT.scenes.mics = {
  sfx(sc, S) { S('chip', T('microphones')); S('hum', T('listen'), { gain: -10 }); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([2.9 - 0.4 * k, 1.75, 1.6 - 0.2 * k], [1.15, 1.35, 0.05], 34, 0.008), P: P(t, { mic: E(t, T('listen') - 0.3, T('listen') + 0.3) }) }; },
  ui(ctx, sc, t) {
    pin3(ctx, t, T('microphones') - 0.1, sc.T.end, [1.25, 1.6, 0.2], 'microphone', { dx: -80, dy: -230 });
    const a = fade(t, T('listen') - 0.2, sc.T.end, 0.3); panel(ctx, 1220, 230, a);
    wave(ctx, (x) => noiseW(x, t), 1220, 70, RED, { alpha: a });
    tag(ctx, t, T('listen') - 0.1, sc.T.end, 'NOISE IN', W / 2, 1080, RED, 44);
    kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'TINY MICS', W / 2, 300, 140, { hi: [5, 6, 7, 8] });
  },
};
RLKIT.scenes.chip = {
  sfx(sc, S) { S('chip', T('chip')); S('wave', T('flips')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([3.0 - 0.5 * k, 1.6, 0.9 - 0.2 * k], [1.2, 1.32, 0.0], 34, 0.006), P: P(t, { cut: lerp(0.45, 0.34, E(t, sc.T.at + 0.05, sc.T.at + 0.6)), chip: E(t, T('chip') - 0.1, T('chip') + 0.4) }) }; },
  ui(ctx, sc, t) {
    pin3(ctx, t, T('chip') - 0.05, sc.T.end, [1.17, 1.34, -0.02], 'chip', { dx: -200, dy: -200 });
    const a = fade(t, T('flips') - 0.3, sc.T.end, 0.3); panel(ctx, 1220, 260, a); const f = Math.cos(Math.PI * E(t, T('flips'), T('upside') + 0.4));
    wave(ctx, (x) => noiseW(x, t) * f, 1220, 80, f > 0 ? RED : BLUE, { alpha: a });
    kinetic(ctx, t, T('flips') - 0.1, sc.T.end, 'FLIPPED', W / 2, 300, 150, { col: BLUE, bar: false });
  },
};
RLKIT.scenes.pull = {
  sfx(sc, S) { S('blip', T('pushes')); S('blip', T('pulls')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam(orb(-0.2 + 0.15 * k, 6.2, 1.8), [0.0, 1.5, 0], 34, 0.06), P: P(t, { cut: 0.34, chip: 1 }) }; },
  ui(ctx, sc, t) {
    const a = fade(t, sc.T.at + 0.05, sc.T.end, 0.3); panel(ctx, 1010, 500, a);
    wave(ctx, (x) => humW(x, t * 0.4), 880, 90, RED, { alpha: a });
    wave(ctx, (x) => -humW(x, t * 0.4), 1140, 90, BLUE, { alpha: a * E(t, T('pulls') - 0.4, T('pulls')) });
    tag(ctx, t, T('pushes') - 0.1, sc.T.end, 'NOISE PUSHES', W / 2, 740, RED, 46); tag(ctx, t, T('pulls') - 0.1, sc.T.end, 'NEW SOUND PULLS', W / 2, 1290, BLUE, 46);
    kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'OPPOSITES', W / 2, 300, 140, { stagger: 0.03 });
  },
};
RLKIT.scenes.speaker = {
  sfx(sc, S) { S('wave', T('plays')); S('blip', T('ear')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([2.6 - 0.3 * k, 1.75, 1.5 - 0.2 * k], [1.0, 1.3, 0.0], 34, 0.006),
    P: P(t, { cut: lerp(0.34, 0.12, E(t, sc.T.at + 0.05, sc.T.at + 0.6)), cone: 0.02 * Math.sin(t * 45) * E(t, T('plays') - 0.2, T('plays') + 0.2) }) }; },
  ui(ctx, sc, t) {
    pin3(ctx, t, T('speaker') - 0.05, sc.T.end, [0.98, 1.55, 0.1], 'speaker', { dx: -230, dy: -200 });
    const [cx, cy, cz] = project([0.9, 1.3, 0.0]); const a = fade(t, T('plays') - 0.1, sc.T.end, 0.3);
    if (a > 0 && cz > 0) { ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = BLUE; ctx.lineWidth = 8; ctx.shadowColor = BLUE; ctx.shadowBlur = 18;
      for (let i = 0; i < 4; i++) { const r = 60 + ((t * 220 + i * 90) % 360); ctx.globalAlpha = a * (1 - r / 420); ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI * 0.72, Math.PI * 1.28); ctx.stroke(); } ctx.restore(); }
    kinetic(ctx, t, T('plays') - 0.1, sc.T.end, 'INTO YOUR EAR', W / 2, 300, 110, { hi: [5, 6, 7, 8, 9, 10, 11, 12], stagger: 0.025 });
  },
};
RLKIT.scenes.meet = {
  sfx(sc, S) { S('wave', sc.T.at + 0.2); S('silence', T('cancel')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam(orb(0.3 - 0.2 * k, 6.0 - 0.3 * k, 1.9), [0.0, 1.5, 0], 34, 0.06), P: P(t, { cut: 0.12 }) }; },
  ui(ctx, sc, t) {
    const a = fade(t, sc.T.at + 0.05, sc.T.end + 0.2, 0.3); panel(ctx, 1020, 480, a); const m = E(t, T('meet') - 0.2, T('cancel') - 0.1), c = E(t, T('cancel') - 0.2, T('cancel') + 0.4);
    wave(ctx, (x) => noiseW(x, t), lerp(880, 1020, m), 85, RED, { alpha: a * (1 - c) });
    wave(ctx, (x) => -noiseW(x, t), lerp(1160, 1020, m), 85, BLUE, { alpha: a * (1 - c) });
    wave(ctx, () => 0, 1020, 0, '#ffffff', { alpha: a * c, w: 10 });
    kinetic(ctx, t, T('cancel') - 0.1, sc.T.end, 'CANCELLED', W / 2, 300, 140, { hi: [0, 1, 2, 3, 4, 5, 6, 7, 8] });
  },
};
RLKIT.scenes.zero = {
  sfx(sc, S) { S('blip', T('plus')); S('stamp', T('nothing')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam(orb(0.1 + 0.1 * k, 5.6, 1.9), [0.0, 1.5, 0], 34, 0.06), P: P(t) }; },
  ui(ctx, sc, t) {
    const a = fade(t, sc.T.at, sc.T.end + 0.2, 0.25); panel(ctx, 1000, 620, a);
    wave(ctx, (x) => humW(x, t * 0.4), 790, 60, RED, { alpha: a, x0: 140, x1: W - 140 });
    tag(ctx, t, T('plus') - 0.1, sc.T.end, '+', W / 2, 920, '#ffffff', 80);
    wave(ctx, (x) => -humW(x, t * 0.4), 1030, 60, BLUE, { alpha: a * E(t, T('plus') - 0.1, T('plus') + 0.2), x0: 140, x1: W - 140 });
    tag(ctx, t, T('nothing') - 0.15, sc.T.end, '=', W / 2, 1150, '#ffffff', 80);
    wave(ctx, () => 0, 1250, 0, '#ffffff', { alpha: a * E(t, T('nothing') - 0.1, T('nothing') + 0.2), x0: 140, x1: W - 140 });
    kinetic(ctx, t, sc.T.at + 0.02, sc.T.end, 'PUSH + PULL = 0', W / 2, 300, 110, { hi: [14], stagger: 0.025 });
  },
};
RLKIT.scenes.hum = {
  sfx(sc, S) { S('hum', sc.T.at + 0.1, { gain: -4 }); S('ding', T('steady')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam(orb(0.6 - 0.15 * k, 7.0 - 0.6 * k, 2.2), [0.0, 1.55, 0], 34, 0.04), P: P(t, { yaw: -0.15 * k }) }; },
  ui(ctx, sc, t) {
    const a = fade(t, sc.T.at + 0.05, sc.T.end, 0.3); panel(ctx, 1150, 300, a); const c = E(t, T('steady') - 0.1, T('steady') + 0.8);
    wave(ctx, (x) => humW(x, t), 1150, 80, RED, { alpha: a * (1 - c * 0.85) });
    wave(ctx, () => 0, 1150, 0, '#ffffff', { alpha: a * c, w: 8 });
    tag(ctx, t, T('plane') - 0.1, sc.T.end, 'PLANE ENGINE HUM', W / 2, 990, '#ffffff', 44);
    kinetic(ctx, t, T('steady') - 0.15, sc.T.end, 'STEADY HUMS', W / 2, 270, 120, { stagger: 0.025, bar: false });
    kinetic(ctx, t, T('steady') + 0.25, sc.T.end, 'EASY', W / 2, 400, 120, { col: ACCENT });
  },
};
RLKIT.scenes.sudden = {
  sfx(sc, S) { S('voice', sc.T.at + 0.1); S('stamp', T('harder')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam(orb(-0.45 + 0.2 * k, 6.6, 2.0), [0.0, 1.55, 0], 34, 0.04), P: P(t) }; },
  ui(ctx, sc, t) {
    const a = fade(t, sc.T.at + 0.05, sc.T.end, 0.3); panel(ctx, 1150, 300, a);
    wave(ctx, (x) => voiceW(x, t), 1150, 70, RED, { alpha: a * 0.9 });
    wave(ctx, (x) => -voiceW(x, t - 0.06), 1150, 70, BLUE, { alpha: a * 0.6 * E(t, T('voices') - 0.2, T('voices') + 0.2) });
    tag(ctx, t, T('voices') - 0.1, sc.T.end, 'VOICES', W / 2, 990, '#ffffff', 44);
    kinetic(ctx, t, sc.T.at + 0.05, T('harder') - 0.15, 'SUDDEN SOUNDS', W / 2, 300, 112, { stagger: 0.025, bar: false });
    stamp(ctx, t, T('harder') - 0.05, sc.T.end + 0.1, 'HARD TO CATCH', W / 2, 330, { size: 100, col: RED, rot: -0.04 });
  },
};
RLKIT.scenes.cush = {
  sfx(sc, S) { S('blip', T('cushions')); S('silence', T('old way')); },
  gl(sc, t) { const k = E(t, sc.T.at, DURATION); return { cam: cam(lerp3([0.4, 1.6, 2.8], HOOK0.pos, E(t, T('old way'), DURATION)), lerp3([-0.72, 1.3, 0.0], HOOK0.tgt, E(t, T('old way'), DURATION)), 34, 0.01),
    P: P(t, { yaw: 0.25 * E(t, T('old way'), DURATION), squish: 0.6 * Math.max(0, Math.sin((t - sc.T.at) * 5)) * (1 - E(t, T('old way'), T('old way') + 0.5)) }) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, T('cushions') - 0.15, DURATION + 1, 'SOFT CUSHIONS', W / 2, 270, 112, { stagger: 0.025, hi: [0, 1, 2, 3] });
    kinetic(ctx, t, T('old way') - 0.15, DURATION + 1, 'BLOCK THE REST', W / 2, 400, 96, { col: ACCENT, bar: false, stagger: 0.025 });
  },
};
