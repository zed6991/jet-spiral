// Real kit: "Why Escalator Steps Have Grooves and Yellow Lines" (shorts/escalator-grooves).
// Hard-surface mechanical studio/station scene: brushed aluminum grooved escalator steps with safety-yellow edges,
// stationary stainless-steel comb plate with individual interlocking fingers, tiled terrazzo landing, side skirt panels,
// and an under-plate spring-loaded safety switch cutaway.
'use strict';
RLKIT.accent = '#ffd23f';
RLKIT.spp = 12;
RLKIT.expo = 1.5;
RLKIT.shutter = 0.5;
RLKIT.look = { bloom: 0.35, vig: 0.24, grain: 0.014, sat: 1.05, fill: 6.8, backdrop: [0.28, 0.32, 0.38] };
RLKIT.glsl = `
#define MAXT 40.0
#define STEPS 210
// uP: 0 time, 1 step scroll, 2 gap-demo (0..1), 3 cutaway (0..1), 4 shoe on (0..1), 5 shoe z, 6 warn red (0..1), 7 cool tech (0..1), 8 switch press (0..1)
const int NLIGHT = 3;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  vec3 tint = mix(vec3(1.0), vec3(1.55, 0.22, 0.14), uP[6]);
  tint = mix(tint, vec3(0.55, 0.85, 1.35), uP[7]);
  if (i == 0){ L = normalize(vec3(-0.5, 0.8, 0.55)); col = vec3(3.3, 3.15, 2.95)*tint; dist = 30.0; soft = 18.0; }
  else if (i == 1){ L = normalize(vec3(0.8, 0.5, -0.45)); col = vec3(1.7, 1.9, 2.25)*mix(vec3(1.0), vec3(0.5, 0.8, 1.4), uP[7]); dist = 30.0; soft = 16.0; }
  else { L = normalize(vec3(0.35, 0.3, 0.9)); col = vec3(0.6, 0.65, 0.75)*mix(1.0, 0.4, uP[6]); dist = 30.0; soft = 12.0; }
}
vec3 ambient(vec3 n){ return vec3(0.032, 0.036, 0.044)*(0.6 + 0.4*n.y); }
vec3 env(vec3 d){
  vec3 c = vec3(0.008, 0.01, 0.014) + vec3(0.022, 0.025, 0.032)*smoothstep(-0.1, 0.6, d.y);
  if (BOUNCE == 1){
    c += vec3(2.4)*smoothstep(0.86, 0.91, dot(d, normalize(vec3(-0.35, 0.88, 0.3))));
    c += vec3(1.8, 1.9, 2.1)*smoothstep(0.035, 0.0, abs(d.y - 0.25))*smoothstep(0.2, 0.6, d.x);
    c += vec3(1.1)*smoothstep(0.035, 0.0, abs(d.y - 0.12))*smoothstep(-0.2, -0.6, d.x);
    c = mix(c, c*vec3(1.5, 0.28, 0.22), uP[6]);
    c = mix(c, c*vec3(0.6, 0.9, 1.4), uP[7]);
  }
  return c;
}

float grooveWave(float x){
  // 0.08 m pitch: rib half-width 0.018, groove half-width 0.022
  float cell = abs(fract(x / 0.08) - 0.5) * 0.08;
  return cell;
}

float stepProfileY(float z){
  // Flat transition landing for z > -0.95; ascending steps for z < -0.95
  if (z >= -0.95) return 0.0;
  float u = (-0.95 - z) / 0.55;
  float idx = floor(u);
  float f = fract(u);
  return -(idx * 0.19 + smoothstep(0.0, 0.14, f) * 0.19);
}

vec2 stepsSDF(vec3 p){
  // Moving escalator steps: z from -5.0 to +0.15, width |x| <= 1.24
  if (p.z > 0.22 || abs(p.x) > 1.32 || p.y > 0.25 || p.y < -2.2) return vec2(0.25, 1.0);
  float sy = stepProfileY(p.z);
  float base = max(abs(p.x) - 1.24, max(p.z - 0.02, p.y - sy));
  base = max(base, sy - 0.22 - p.y);
  // Step joint seams moving at uP[1]
  float sz = p.z - uP[1];
  float joint = abs(fract(sz / 0.55) - 0.5) * 0.55;
  if (joint < 0.012 && p.y > sy - 0.03) base = max(base, 0.012 - joint);
  // Grooves (suppressed when uP[2] gap-demo is active)
  float gMask = 1.0 - uP[2];
  float cell = grooveWave(p.x);
  float inGroove = smoothstep(0.016, 0.021, cell) * step(abs(p.x), 1.12);
  float d = base + 0.032 * inGroove * gMask;
  // Yellow safety border along outer edges and step front/back
  float yel = step(1.06, abs(p.x)) * step(abs(p.x), 1.24);
  if (joint < 0.055 && p.z > -0.95) yel = max(yel, 1.0);
  float id = mix(1.0, 2.0, yel);
  if (inGroove > 0.5 && gMask > 0.5 && p.y < sy - 0.008) id = 3.0;
  return vec2(d * 0.65, id);
}

vec2 combPlateSDF(vec3 p){
  // Stationary landing comb plate: z >= -0.22 to 1.45, width |x| <= 1.28
  float gapShift = uP[2] * 0.14;
  float cz = p.z - gapShift;
  if (cz < -0.35 || cz > 1.55 || abs(p.x) > 1.38 || abs(p.y) > 0.35) return vec2(0.35, 4.0);
  // Cutaway window when uP[3] > 0.01
  float cutBox = sdBox(p - vec3(0.0, 0.0, 0.38), vec3(0.55, 0.25, 0.28));
  // Main landing plate behind teeth (z >= -0.02)
  float plate = sdBox(vec3(p.x, p.y + 0.032, cz - 0.62), vec3(1.26, 0.035, 0.64)) - 0.004;
  // Individual comb fingers extending from z = -0.02 out to z = -0.24, aligned inside step grooves
  float cell = grooveWave(p.x);
  // Tooth sits centered at groove center (cell near 0.04)
  float toothX = abs(cell - 0.04) - 0.012;
  float toothTaper = smoothstep(-0.24, -0.02, cz);
  float toothY = abs(p.y + 0.016 - 0.006 * (1.0 - toothTaper)) - mix(0.004, 0.016, toothTaper);
  float toothZ = max(-0.24 - cz, cz - 0.01);
  float teeth = max(max(toothX, toothY), toothZ);
  // Hide teeth during wide-gap demo (uP[2])
  if (uP[2] > 0.5) teeth = 1.0;
  float d = min(plate, teeth);
  if (uP[3] > 0.1) d = max(d, -cutBox * uP[3]);
  // Recessed bolts along z = 0.22
  float bx = abs(fract((p.x + 0.25) / 0.5) - 0.5) * 0.5;
  float bolt = max(length(vec2(bx, p.z - 0.22)) - 0.022, abs(p.y - 0.004) - 0.006);
  if (uP[3] < 0.2 && abs(p.x) < 1.1) d = min(d, bolt);
  return vec2(d * 0.7, 4.0);
}

vec2 switchMechSDF(vec3 p){
  if (uP[3] < 0.05) return vec2(10.0, 7.0);
  vec3 q = p - vec3(0.0, -0.11, 0.36);
  // Recessed steel housing cavity
  float cavity = sdBox(q, vec3(0.48, 0.08, 0.22));
  // Coiled spring along z
  float ang = atan(q.y, q.x);
  float zc = q.z + 0.02 * uP[8];
  float coil = length(vec2(length(q.xy - vec2(-0.14, 0.0)) - 0.042, mod(zc + ang * 0.032 / TAU, 0.032) - 0.016)) - 0.008;
  coil = max(coil, abs(zc) - 0.11);
  // Brass contact block + plunger
  float brass = sdBox(q - vec3(0.14, 0.0, 0.02 * uP[8]), vec3(0.08, 0.045, 0.09)) - 0.006;
  float rod = sdCyl((q - vec3(-0.14, 0.0, 0.0)).xzy, 0.016, 0.14);
  float d = min(min(coil, rod), brass);
  return vec2(d, brass < min(coil, rod) ? 7.0 : 4.0);
}

vec2 shoeSDF(vec3 p){
  if (uP[4] < 0.05) return vec2(10.0, 8.0);
  vec3 q = p - vec3(-0.18, 0.048, uP[5]);
  q.xz = rot(0.14) * q.xz;
  // Tapered sneaker toe + midsole + foxing + curved dangling shoelace
  vec3 qt = q; qt.x /= 1.0 - 0.25 * clamp(q.z / 0.24, 0.0, 1.0);
  float sole = sdBox(qt - vec3(0.0, -0.022, 0.0), vec3(0.105, 0.018, 0.23)) - 0.018;
  float upper = sdBox(qt - vec3(0.0, 0.026, -0.01), vec3(0.09, 0.036, 0.19)) - 0.036;
  upper = min(upper, length((qt - vec3(0.0, 0.012, 0.14)) * vec3(1.1, 1.6, 0.85)) - 0.085);
  // Tongue/collar cutout hint
  float collar = length((qt - vec3(0.0, 0.085, -0.11)) * vec3(1.1, 0.9, 1.0)) - 0.075;
  upper = max(upper, -collar);
  // Curved dangling shoelace loop
  float lz = q.z - 0.24;
  float lace = length(vec2(q.x - 0.055 * sin(lz * 16.0), q.y + 0.016 - 0.012 * cos(lz * 10.0))) - 0.0065;
  lace = max(lace, abs(lz - 0.06) - 0.12);
  float id = 8.0;
  float d = sole;
  if (upper < d){ d = upper; id = 9.0; }
  if (lace < d){ d = lace; id = 10.0; }
  return vec2(d * 0.72, id);
}

vec2 map(vec3 p){
  // Terrazzo station floor (y = -0.004 behind landing, cut open when uP[3] cutaway is active)
  float floorY = (p.z > 0.0) ? -0.004 : -3.0;
  float fl = p.y - floorY;
  if (uP[3] > 0.1){
    float cutBox = sdBox(p - vec3(0.0, 0.0, 0.38), vec3(0.55, 0.25, 0.28));
    fl = max(fl, -cutBox * uP[3]);
    // Finite recessed tray floor underneath the cutaway
    float tray = sdBox(p - vec3(0.0, -0.20, 0.38), vec3(0.58, 0.02, 0.30));
    fl = min(fl, tray);
  }
  vec2 res = vec2(fl, 6.0);
  // Skirt side panels (stationary dark brushed steel at |x| >= 1.29)
  float skirt = max(1.29 - abs(p.x), abs(p.x) - 1.46);
  skirt = max(skirt, p.y - 0.85);
  skirt = max(skirt, -0.05 - (p.y - stepProfileY(min(p.z, 0.0))));
  skirt = max(skirt, p.z - 1.5);
  res = opU(res, vec2(skirt, 5.0));
  // Glass balustrade hint above skirt
  float rail = max(abs(abs(p.x) - 1.37) - 0.035, abs(p.y - 0.92) - 0.03);
  rail = max(rail, p.z - 1.5);
  res = opU(res, vec2(rail, 5.0));
  res = opU(res, stepsSDF(p));
  res = opU(res, combPlateSDF(p));
  res = opU(res, switchMechSDF(p));
  res = opU(res, shoeSDF(p));
  return res;
}

Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (id < 1.5){
    // Brushed cast aluminum step ribs with longitudinal wear
    float brush = fbm3(p * vec3(45.0, 12.0, 4.0), 3);
    m.alb = vec3(0.62, 0.65, 0.69) * (0.85 + 0.28 * brush);
    m.metal = 0.55; m.rough = 0.22 + 0.14 * brush;
  } else if (id < 2.5){
    // Safety yellow painted border with subtle scuffing
    float wear = fbm3(p * 18.0, 3);
    m.alb = mix(vec3(0.92, 0.68, 0.04), vec3(0.55, 0.48, 0.25), smoothstep(0.58, 0.75, wear));
    m.rough = 0.28 + 0.18 * wear; m.spec = 0.9;
  } else if (id < 3.5){
    // Dark anodized groove valleys
    m.alb = vec3(0.06, 0.065, 0.072); m.rough = 0.52; m.metal = 0.15;
  } else if (id < 4.5){
    // Brushed stainless steel comb plate & teeth
    float grain = fbm3(p * vec3(32.0, 15.0, 6.0), 3);
    m.alb = vec3(0.68, 0.71, 0.75) * (0.88 + 0.22 * grain);
    m.metal = 0.62; m.rough = 0.18 + 0.1 * grain;
  } else if (id < 5.5){
    // Dark brushed skirt panel & handrail
    float brush = fbm3(p * vec3(6.0, 20.0, 4.0), 3);
    m.alb = vec3(0.11, 0.12, 0.14) * (0.85 + 0.25 * brush);
    m.metal = 0.4; m.rough = 0.26;
  } else if (id < 6.5){
    // Speckled terrazzo station floor with subtle tile seams
    float spec = h3(ivec3(floor(p * 42.0)));
    float seam = smoothstep(0.015, 0.0, abs(fract(p.x * 0.8) - 0.5)) + smoothstep(0.015, 0.0, abs(fract(p.z * 0.8) - 0.5));
    m.alb = vec3(0.32, 0.33, 0.35) * (0.88 + 0.24 * spec);
    m.alb *= 1.0 - 0.35 * clamp(seam, 0.0, 1.0);
    m.rough = 0.32 + 0.12 * fbm3(p * 5.0, 3); m.spec = 0.85;
  } else if (id < 7.5){
    // Brass electrical safety switch contact + warm status glow
    m.alb = vec3(0.86, 0.66, 0.22); m.metal = 0.72; m.rough = 0.2;
    m.emit = mix(vec3(0.0), vec3(0.15, 0.65, 1.0), uP[7]) * (1.0 - uP[8]) * 0.35;
  } else if (id < 8.5){
    // Sneaker white vulcanized rubber sole
    m.alb = vec3(0.84, 0.83, 0.80); m.rough = 0.45;
  } else if (id < 9.5){
    // Deep navy canvas upper
    float weave = fbm3(p * 55.0, 2);
    m.alb = vec3(0.08, 0.13, 0.24) * (0.85 + 0.3 * weave); m.rough = 0.68;
  } else {
    // Crisp white cotton shoelace
    m.alb = vec3(0.92, 0.91, 0.88); m.rough = 0.7;
  }
  // Red hazard glow inside the gap when uP[2] (wide-gap danger demo) is active
  if (uP[2] > 0.2 && p.z > -0.15 && p.z < 0.08 && p.y < -0.015){
    m.emit += vec3(1.4, 0.12, 0.06) * uP[2];
  }
  return m;
}
`;

const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const YEL = RLKIT.accent, RED = '#ff4b4b', BLU = '#66d9ff';
function cam(pos, tgt, fov = 34, aper = 0.0, roll = 0) {
  return { pos, tgt, fov, aper, roll, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) };
}
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

function stepScroll(t) { return t * 0.42; }
const P = (t, o = {}) => [t, stepScroll(t), o.gap ?? 0, o.cut ?? 0, o.shoe ?? 0, o.shoeZ ?? -0.55, o.warn ?? 0, o.tech ?? 0, o.press ?? 0];

RLKIT.under = (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, 520); g.addColorStop(0, 'rgba(0,0,0,0.48)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 520);
  const b = ctx.createLinearGradient(0, 1380, 0, 1720); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(0.5, 'rgba(0,0,0,0.52)'); b.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = b; ctx.fillRect(0, 1380, W, 340);
};

// Opening macro looking down at the moving grooves + yellow line meeting the comb plate
const HOOK0 = cam([0.36, 0.72, -1.35], [0.06, 0.0, -0.18], 34, 0.015);

RLKIT.scenes.hook = {
  sfx(sc, S) { S('riser', 0.05); S('hum', 0.15, { gain: -8 }); S('blip', T('grooves')); },
  gl(sc, t) {
    const k = E(t, 0, sc.T.end);
    return { cam: cam(lerp3(HOOK0.pos, [0.12, 0.54, -1.08], k), lerp3(HOOK0.tgt, [0.02, 0.0, -0.15], k), 34, 0.015), P: P(t) };
  },
  ui(ctx, sc, t) {
    const p = project([0.02, 0.0, -0.24]);
    ring(ctx, t, T('grooves') - 0.1, sc.T.end + 0.15, clamp(p[0], 260, W - 280), p[1], 140, { label: 'why grooves?' });
  },
};

RLKIT.scenes.grip = {
  sfx(sc, S) { S('blip', sc.T.at + 0.1); },
  gl(sc, t) {
    const k = E(t, sc.T.at, sc.T.end);
    return { cam: cam([0.92 - 0.22 * k, 0.88, -1.85 + 0.2 * k], [-0.05, 0.04, -0.25], 36, 0.012), P: P(t, { shoe: 1, shoeZ: -0.62 + 0.25 * k }) };
  },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'NOT JUST FOR GRIP', W / 2, 310, 102, { hi: [13, 14, 15, 16] });
  },
};

RLKIT.scenes.system = {
  sfx(sc, S) { S('stamp', sc.T.at + 0.05); },
  gl(sc, t) {
    const k = E(t, sc.T.at, sc.T.end);
    return { cam: cam([-0.95 + 0.3 * k, 0.68, -1.35], [0.0, 0.0, -0.1], 34, 0.015), P: P(t, { warn: 0.45 }) };
  },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'SAFETY SYSTEM', W / 2, 310, 114, { col: YEL });
  },
};

RLKIT.scenes.landing = {
  sfx(sc, S) { S('clack', sc.T.at + 0.25, { gain: -6 }); },
  gl(sc, t) {
    const k = E(t, sc.T.at, sc.T.end);
    return { cam: cam([0.42 - 0.18 * k, 0.38, -0.92 + 0.15 * k], [0.0, 0.0, -0.05], 32, 0.012), P: P(t) };
  },
  ui(ctx, sc, t) {
    pin3(ctx, t, sc.T.at + 0.2, sc.T.end, [0.0, 0.0, -0.04], 'LANDING SEAM', { dy: -180 });
  },
};

RLKIT.scenes.gap = {
  sfx(sc, S) { S('alarm', sc.T.at + 0.1, { gain: -8 }); S('stamp', T('pulled')); },
  gl(sc, t) {
    const k = E(t, sc.T.at, sc.T.end);
    return { cam: cam([0.28 + 0.14 * k, 0.42, -0.78], [-0.08, -0.02, -0.02], 32, 0.012, -0.03), P: P(t, { gap: 1, shoe: 1, shoeZ: -0.35 + 0.14 * k, warn: 1 }) };
  },
  ui(ctx, sc, t) {
    stamp(ctx, t, sc.T.at + 0.15, sc.T.end, 'PINCH ZONE', W / 2, 360, { size: 112, col: RED, rot: -0.04 });
  },
};

RLKIT.scenes.comb = {
  sfx(sc, S) { S('clack', sc.T.at + 0.2); S('ding', T('comb plate')); },
  gl(sc, t) {
    const k = E(t, sc.T.at, sc.T.end);
    return { cam: cam([-0.32 + 0.22 * k, 0.24, -0.62 + 0.1 * k], [0.0, 0.0, -0.10], 30, 0.008), P: P(t) };
  },
  ui(ctx, sc, t) {
    pin3(ctx, t, T('comb plate') - 0.1, sc.T.end, [0.04, 0.005, -0.12], 'COMB TEETH', { dx: -190, dy: -220, sub: 'INTERLOCKING' });
  },
};

RLKIT.scenes.sweep = {
  sfx(sc, S) { S('whoosh', sc.T.at + 0.2, { gain: -7 }); },
  gl(sc, t) {
    const k = E(t, sc.T.at, sc.T.end);
    return { cam: cam([0.55, 0.34, -0.75 + 0.45 * k], [-0.15, 0.02, -0.15 + 0.35 * k], 33, 0.012), P: P(t, { shoe: 1, shoeZ: -0.45 + 0.62 * k }) };
  },
  ui(ctx, sc, t) {
    const k = E(t, sc.T.at + 0.15, sc.T.end - 0.1);
    const pts = [[-0.25, 0.02, -0.4], [-0.22, 0.02, -0.12], [-0.18, 0.02, 0.15]].map((p) => project(p));
    glowLine(ctx, pts, k, 7, YEL, { head: true });
  },
};

RLKIT.scenes.switch = {
  sfx(sc, S) { S('trip', sc.T.at + 0.35); S('ding', T('power')); },
  gl(sc, t) {
    const k = E(t, sc.T.at, sc.T.end);
    const press = E(t, sc.T.at + 0.3, sc.T.at + 0.75);
    return { cam: cam([0.38 - 0.15 * k, 0.62, -0.35 + 0.1 * k], [0.0, -0.08, 0.36], 34, 0.01), P: P(t, { cut: 1, tech: 1, press }) };
  },
  ui(ctx, sc, t) {
    const a = fade(t, sc.T.at + 0.15, sc.T.end, 0.25);
    if (a > 0) {
      ctx.save(); ctx.globalAlpha *= a; card(ctx, W / 2, 315, 560, 200, 0.85);
      shadowText(ctx, '2.5 mm', W / 2, 295, 118, BLU, { weight: 900 });
      shadowText(ctx, 'SAFETY CUTOFF TRIGGER', W / 2, 378, 30, '#fff', { weight: 700, ls: '3px' });
      ctx.restore();
    }
    pin3(ctx, t, sc.T.at + 0.25, sc.T.end, [-0.14, -0.10, 0.36], 'SPRING SWITCH', { dx: -140, dy: -210 });
  },
};

RLKIT.scenes.yellow = {
  sfx(sc, S) { S('blip', sc.T.at + 0.15); },
  gl(sc, t) {
    const k = E(t, sc.T.at, sc.T.end);
    return { cam: cam([0.85 - 0.15 * k, 0.65, -1.25 + 0.2 * k], [1.15, 0.0, -0.35], 34, 0.012), P: P(t) };
  },
  ui(ctx, sc, t) {
    pin3(ctx, t, sc.T.at + 0.15, sc.T.end, [1.26, 0.0, -0.35], 'SIDE SKIRT GAP', { dx: -160, dy: -220, sub: 'KEEP FEET CLEAR' });
  },
};

RLKIT.scenes.end = {
  sfx(sc, S) { S('ding', T('tight side')); },
  gl(sc, t) {
    const k = E(t, sc.T.at, DURATION);
    return { cam: cam(lerp3([0.75, 0.68, -1.45], HOOK0.pos, k), lerp3([0.85, 0.0, -0.3], HOOK0.tgt, k), 34, 0.015), P: P(t) };
  },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.1, DURATION + 1, 'SAVES YOUR SHOES', W / 2, 310, 104, { hi: [11, 12, 13, 14, 15] });
  },
};
