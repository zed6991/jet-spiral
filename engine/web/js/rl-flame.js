// Real kit: "Why Fire Always Points Up" (shorts/flame-up). Candle with an emissive volumetric flame that morphs from an
// Earth teardrop (buoyant, sooty yellow) to a microgravity sphere (blue), lighting translucent wax and a varnished table.
'use strict';
RLKIT.accent = '#ffb347';
RLKIT.spp = 10;
RLKIT.expo = 1.0;
RLKIT.look = { bloom: 0.55, vig: 0.35, grain: 0.022, sat: 1.1 };

RLKIT.glsl = `
#define MAXT 80.0
#define STEPS 200
#define HAS_VOLUME
// uP: 0 morph (0 teardrop, 1 sphere), 1 soot (1 yellow, 0 blue), 2 table, 3 flame power, 4 flicker, 5 candle y offset,
//     6 cool fill, 7 soot sparkles
vec3 FC(){ return vec3(0.0, mix(0.98, 0.85, uP[0]) + uP[5], 0.0); }
vec3 flameCol(){ return mix(vec3(0.3,0.45,1.0)*0.45, vec3(1.0,0.6,0.26), uP[1])*uP[3]; }
const int NLIGHT = 2;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  if (i == 0){
    vec3 c = FC() + vec3(0.0, 0.25, 0.0); vec3 d = c - p; dist = length(d); L = d/dist;
    float fl = 1.0 + (0.07*sin(uTime*13.0) + 0.05*sin(uTime*29.0 + 1.0) + 0.04*sin(uTime*5.3))*uP[4];
    col = flameCol()*16.0*fl/(dist*dist + 0.4); soft = 5.0; dist -= 0.4;
  } else { L = normalize(vec3(0.7, 0.45, -0.6)); col = vec3(0.12,0.15,0.22)*uP[6]; dist = 30.0; soft = 4.0; }
}
vec3 ambient(vec3 n){ return vec3(0.004,0.0045,0.006) + flameCol()*0.008; }
vec3 env(vec3 d){
  vec3 c = mix(vec3(0.002,0.002,0.003), vec3(0.006,0.005,0.006), smoothstep(-0.5, 0.5, d.y));
  float tbl = uP[2];
  for (int i = 0; i < 18; i++){
    float fi = float(i);
    vec3 bd = normalize(vec3((h1(fi*3.0)*2.0-1.0)*1.3, (h1(fi*3.0+1.0)*2.0-1.0)*0.9 + 0.1, -1.0));
    float s = smoothstep(0.9993, 0.99955, dot(d, bd));
    vec3 warm = mix(vec3(1.0,0.55,0.2), vec3(1.0,0.75,0.45), h1(fi + 9.0));
    vec3 cool = mix(vec3(0.35,0.55,1.0), vec3(0.8,0.9,1.0), h1(fi + 9.0));
    c += s*mix(cool, warm, tbl)*(0.25 + 0.5*h1(fi + 50.0));
  }
  return c;
}
float sdEll(vec3 p, vec3 r){ float k0 = length(p/r), k1 = length(p/(r*r)); return k0*(k0 - 1.0)/k1; }
vec2 map(vec3 p){
  vec3 q = p - vec3(0.0, uP[5], 0.0);
  float body = sdRCyl(q - vec3(0.0, -1.9, 0.0), 1.0, 1.9, 0.1);
  body = max(body, -sdEll(q - vec3(0.0, 0.02, 0.0), vec3(0.86, 0.16, 0.86)));
  body += 0.012*sin(atan(q.z, q.x)*7.0 + q.y*0.8)*smoothstep(-0.6, 0.0, q.y);   // soft melted rim
  vec2 r = vec2(body, 1.0);
  vec3 w = q - vec3(0.0, 0.0, 0.0); w.x -= 0.18*max(w.y - 0.1, 0.0)*max(w.y - 0.1, 0.0);
  r = opU(r, vec2(sdCyl(w - vec3(0.0, 0.3, 0.0), 0.032, 0.36) - 0.004, 2.0));
  if (uP[2] > 0.5) r = opU(r, vec2(p.y + 3.8, 3.0));
  return r;
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  vec3 q = p - vec3(0.0, uP[5], 0.0);
  if (id < 1.5){
    float nz = fbm3(q*vec3(3.0, 0.8, 3.0), 3);
    m.alb = vec3(0.86, 0.80, 0.68)*(0.93 + 0.1*nz); m.rough = 0.38; m.sss = 0.9; m.sssCol = vec3(1.0, 0.62, 0.36);
    float rr = length(q.xz);
    if (q.y > -0.18 && rr < 0.9){ m.rough = 0.05; m.alb *= 0.85; }               // liquid pool
    // light scattering through the wax near the flame
    m.emit = vec3(1.0, 0.5, 0.2)*flameCol()*0.6*exp(min(q.y, 0.0)*2.4)*(0.35 + 0.65*smoothstep(0.4, 1.0, rr));
  } else if (id < 2.5){
    m.alb = vec3(0.02); m.rough = 0.9;
    m.emit = vec3(1.0, 0.28, 0.04)*4.0*smoothstep(0.45, 0.66, q.y)*uP[3]*uP[1];
  } else {
    vec3 wp = p*vec3(0.25, 1.0, 2.2);
    float g = fbm3(vec3(wp.x*0.6, 0.0, wp.z) + vec3(0.0, 0.0, fbm3(p*0.3, 2)*3.0), 4);
    float rings = 0.5 + 0.5*sin(g*28.0);
    m.alb = mix(vec3(0.07,0.035,0.018), vec3(0.20,0.11,0.055), rings*0.6 + 0.4*g);
    m.rough = 0.22 + 0.1*g;
  }
  return m;
}
vec3 flameEmit(vec3 p){
  vec3 q = p - FC();
  float m = uP[0], h = max(q.y, 0.0), fk = uP[4]*(1.0 - m);
  q.x += ((sin(uTime*7.0 + q.y*1.5)*0.05) + (noise3(vec3(uTime*2.6, q.y*0.7, 0.0)) - 0.5)*0.14)*h*h*0.55*fk;
  q.z += (noise3(vec3(0.0, q.y*0.7, uTime*2.6)) - 0.5)*0.11*h*h*0.55*fk;
  float up = mix(2.6, 1.0, m), dn = mix(0.95, 1.0, m), rad = mix(0.4, 0.95, m);
  float stretch = 1.0 + 0.06*sin(uTime*11.0)*fk;
  vec3 s = vec3(q.x, q.y/(q.y > 0.0 ? up*stretch : dn), q.z);
  float d = length(s)/rad;
  d += (noise3(q*3.2 + vec3(0.0, -uTime*4.5, 0.0)) - 0.5)*mix(0.14, 0.06, m);
  if (d > 1.2) return vec3(0.0);
  float shell = smoothstep(1.05, 0.7, d);
  float yv = q.y/(rad*up);
  float core = smoothstep(0.62, 0.2, length(vec3(q.x, (q.y + 0.2)/1.5, q.z))/rad)*(1.0 - m);
  float yel = smoothstep(-0.25, 0.3, yv)*shell*(1.0 - 0.9*core);
  float blue = smoothstep(0.7, 1.0, d)*smoothstep(1.2, 1.0, d)*smoothstep(0.45, -0.3, yv);
  vec3 cY = mix(vec3(1.0, 0.3, 0.04), vec3(1.0, 0.8, 0.48), smoothstep(0.95, 0.35, d))*5.5;
  vec3 cB = vec3(0.16, 0.32, 1.0)*2.4;
  float sph = smoothstep(1.15, 0.75, d)*(0.25 + 0.75*smoothstep(0.35, 0.95, d));   // microgravity: a glowing blue shell
  vec3 e = cY*yel*uP[1]*mix(1.0, 0.45, m) + cB*(blue*(1.0 - m)*1.6 + m*sph*0.42);
  e += vec3(1.0, 0.75, 0.4)*30.0*pow(noise3(q*26.0 + vec3(0.0, -uTime*5.0, 0.0)), 14.0)*uP[7]*yel;
  return e*uP[3];
}
vec4 volume(vec3 ro, vec3 rd, float tmax, float jit){
  vec3 oc = ro - FC() - vec3(0.0, 0.6*(1.0 - uP[0]), 0.0);
  float R = mix(2.6, 1.5, uP[0]);
  float b = dot(oc, rd), c = dot(oc, oc) - R*R, h = b*b - c; if (h < 0.0) return vec4(0.0, 0.0, 0.0, 1.0);
  h = sqrt(h); float t0 = max(-b - h, 0.0), t1 = min(-b + h, tmax); if (t1 <= t0) return vec4(0.0, 0.0, 0.0, 1.0);
  const int N = 64; float dt = (t1 - t0)/float(N);
  vec3 acc = vec3(0.0); float T = 1.0;
  for (int i = 0; i < N; i++){
    vec3 e = flameEmit(ro + rd*(t0 + (float(i) + jit)*dt));
    acc += T*e*dt; T *= exp(-dot(e, vec3(0.33))*0.015*dt);
  }
  return vec4(acc, T);
}
`;

const T = (s) => cue(s);
const ease2 = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
function cam(t, dist, y, a0, tgtY = 0.8, spd = 0.03, fov = 30, aper = 0.06) {
  const a = a0 + spd * t; return { pos: [Math.sin(a) * dist, y, Math.cos(a) * dist], tgt: [0, tgtY, 0], fov, aper, focus: dist };
}
// P: morph, soot, table, power, flicker, candleY, coolFill, sparkle
const EARTH = (o = {}) => [o.morph ?? 0, o.soot ?? 1, 1, o.power ?? 1, 1, 0, 0.3, o.sparkle ?? 0];
const SPACE = (t, o = {}) => [o.morph ?? 1, o.soot ?? 0.05, 0, o.power ?? 1, 0, Math.sin(t * 0.9) * 0.12, 1, 0];
const fp = () => project([0, 1.0, 0]);   // flame centre on screen

RLKIT.scenes.hook = {
  sfx(sc, S) { S('riser', T('glowing') - 0.6); S('ding', T('ball')); },
  gl(sc, t) { return { cam: cam(t, 13.5 - 0.5 * t, 1.8, -0.3, 0.0), P: SPACE(t) }; },
  ui(ctx, sc, t) {
    title(ctx, t, 0.3, sc.T.end + 0.3, 'ON A SPACE STATION', W / 2, 290, 62, { ls: '5px' });
    const p = fp();
    callout(ctx, t, T('glowing') - 0.1, sc.T.end + 0.2, 'a blue ball', W - 250, p[1] - 330, p[0] + 70, p[1] - 80, { size: 42, col: '#9ec5ff' });
  },
};
RLKIT.scenes.question = {
  sfx(sc, S) { S('stamp', T('up')); },
  gl(sc, t, lt) { return { cam: cam(t, 14 - 0.8 * ease.out(clamp(lt / 2.5)), 1.0, 0.15, 0.1), P: EARTH() }; },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.2, sc.T.end + 0.3, 'SO WHY DOES FIRE', W / 2, 270, 60, { ls: '5px' });
    title(ctx, t, T('point') - 0.1, sc.T.end + 0.3, 'POINT UP?', W / 2, 380, 120, { col: RLKIT.accent });
  },
};
// rising hot-gas streaks above the flame
function streaks(ctx, t, x, y, k, speed, col, n = 9) {
  for (let i = 0; i < n; i++) {
    const ph = (t * speed * (0.7 + hash(i) * 0.6) + hash(i + 3)) % 1, xx = x + (hash(i + 7) - 0.5) * 220 * (0.4 + ph), yy = y - ph * 620;
    glowLine(ctx, [[xx, yy + 70], [xx + Math.sin(t * 3 + i) * 10, yy]], 1, 5, col, { alpha: k * Math.sin(ph * Math.PI) * 0.9 });
  }
}
RLKIT.scenes.hotgas = {
  sfx(sc, S) { S('whoosh', T('rises') - 0.1); },
  gl(sc, t) { return { cam: cam(t, 14.5, 0.8, 0.35, 0.4), P: EARTH() }; },
  ui(ctx, sc, t) {
    const p = project([0, 1.9, 0]), k = fade(t, T('hot gas') - 0.1, sc.T.end + 0.2);
    streaks(ctx, t, p[0], p[1], k, t > T('rises') ? 1.4 : 0.6, '#ff9a3c');
    callout(ctx, t, T('hot gas') - 0.1, sc.T.end + 0.2, 'hot gas', 250, 330, p[0] - 30, p[1] - 40, { size: 42, col: '#ffb347' });
    callout(ctx, t, T('lighter') - 0.1, sc.T.end + 0.2, 'lighter than air', W - 270, 470, null, null, { size: 36 });
    title(ctx, t, T('rises') - 0.05, sc.T.end + 0.2, 'IT RISES', W / 2, 1180, 96, { ls: '8px' });
  },
};
RLKIT.scenes.pulls = {
  sfx(sc, S) { S('whoosh', T('fresh') - 0.1); S('ding', T('teardrop')); },
  gl(sc, t) { return { cam: cam(t, 12.5, 0.6, -0.2, 0.2), P: EARTH() }; },
  ui(ctx, sc, t) {
    const b = project([0, 0.35, 0]), top = project([0, 2.8, 0]);
    const k = fade(t, T('fresh') - 0.2, sc.T.end + 0.2), dk = ease.out(clamp(inv(T('fresh') - 0.2, T('bottom') + 0.4, t)));
    for (const sgn of [-1, 1]) {
      const pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push([b[0] + sgn * (430 - 400 * u) , b[1] + 40 - Math.sin(u * Math.PI * 0.5) * 30 - u * u * 60]); }
      glowLine(ctx, pts, dk, 6, '#7fb8ff', { head: true, alpha: k });
    }
    streaks(ctx, t, top[0], top[1] + 60, k * 0.7, 1.2, '#ff9a3c', 6);
    callout(ctx, t, T('fresh') - 0.1, sc.T.end + 0.2, 'fresh air', 220, b[1] + 200, null, null, { size: 40, col: '#9ec5ff' });
    callout(ctx, t, T('teardrop') - 0.15, sc.T.end + 0.2, 'teardrop', W - 230, top[1] - 120, top[0] + 30, top[1] + 120, { size: 42, col: RLKIT.accent });
  },
};
RLKIT.scenes.space = {
  sfx(sc, S) { S('riser', T('spreads') - 0.4); S('ding', T('round')); },
  gl(sc, t) {
    const k = ease2(t, T('spreads') - 0.2, T('direction') + 0.3);
    return { cam: cam(t, 13, 1.6, 0.5, 0.1), P: SPACE(t, { morph: k, soot: 1 - 0.85 * k }) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, 'IN SPACE', W / 2, 280, 96, { ls: '10px' });
    callout(ctx, t, T('isn\'t lighter') - 0.1, T('spreads') + 0.2, 'nothing rises', W / 2, 430, null, null, { size: 40 });
    const p = project([0, 0.85, 0]), k = ease.out(clamp(inv(T('spreads'), T('direction') + 0.4, t))), a = fade(t, T('spreads'), sc.T.end + 0.2);
    for (let i = 0; i < 8; i++) { const ang = (i / 8) * TAU + 0.2, r0 = 190, r1 = 190 + 170 * k; glowLine(ctx, [[p[0] + Math.cos(ang) * r0, p[1] + Math.sin(ang) * r0], [p[0] + Math.cos(ang) * r1, p[1] + Math.sin(ang) * r1]], 1, 5, '#9ec5ff', { head: k > 0.1, alpha: a * clamp(k * 3) }); }
    title(ctx, t, T('round') - 0.1, sc.T.end + 0.2, 'A ROUND FLAME', W / 2, 430, 64, { col: '#9ec5ff', ls: '4px' });
  },
};
RLKIT.scenes.soot = {
  sfx(sc, S) { S('blip', T('soot')); },
  gl(sc, t, lt) {
    const d = 5.2 - 0.8 * ease.out(clamp(lt / 2.5));
    return { cam: { ...cam(t, d, 1.6, -0.1, 1.5, 0.03, 32, 0.0), focus: d }, P: EARTH({ sparkle: 1, power: 0.75 }) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, T('That\'s') + 0.1, 'AND THE YELLOW?', W / 2, 300, 72, { col: RLKIT.accent, ls: '4px' });
    callout(ctx, t, T('soot') - 0.1, sc.T.end + 0.2, 'soot', W / 2, 260, null, null, { size: 64, sub: 'tiny bits, glowing hot', subCol: RLKIT.accent });
  },
};
RLKIT.scenes.blue = {
  sfx(sc, S) { S('riser', T('burns') - 0.5); S('stamp', T('blue')); },
  gl(sc, t, lt) {
    const k = ease2(t, sc.T.at + 0.1, T('burns'));
    return { cam: cam(t, 13, 1.8, -0.3, 0.0), P: SPACE(t, { morph: 1, soot: 0.6 * (1 - k) + 0.05 }) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.2, DURATION + 1, 'LESS SOOT', W / 2, 270, 70, { ls: '6px' });
    title(ctx, t, T('blue') - 0.1, DURATION + 1, '= BLUE', W / 2, 380, 110, { col: '#9ec5ff' });
  },
};
