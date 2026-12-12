// Real kit: "How Do Ships Survive Waves Taller Than Them?" (shorts/ship-waves). A night storm sea in the studio: height-field
// ocean (swell + a travelling rogue wave + ripples) with glossy Fresnel water, crest glow and foam, a lightning-lit storm sky,
// a cargo ship (tapered bow, container stacks, bridge, bulwarks with freeing ports) floating on the same swell in JS, a
// cut-away mode (engines + ballast low in the hull), deck water that drains through the ports, and the Draupner platform.
// Model scale: 1 unit = 10 m for the platform/building/rogue shots.
'use strict';
RLKIT.accent = '#5ce1e6';
RLKIT.spp = 12;
RLKIT.shutter = 0.4;
RLKIT.look = { bloom: 0.45, vig: 0.28, grain: 0.02, sat: 1.0, fill: 5.0, backdrop: [0.06, 0.08, 0.1] };
RLKIT.expo = 2.1;
RLKIT.glsl = `
#define MAXT 60.0
#define STEPS 220
// uP: 0 t, 1 sea state, 2 rogue height, 3 rogue z, 4 lightning, 5 ship, 6 platform, 7 floors, 8 cutaway, 9 deck water, 10 drain, 11 containers
// uV[0] ship pos.xyz + yaw, uV[1] pitch, roll
const int NLIGHT = 3;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  if (i == 0){ L = normalize(vec3(0.3, 0.55, 0.85)); col = vec3(1.2, 1.4, 1.75)*(1.0 + 5.0*uP[4]); dist = 50.0; soft = 14.0; }
  else if (i == 1){ L = normalize(vec3(-0.6, 0.5, -0.6)); col = vec3(0.9, 0.75, 0.6); dist = 50.0; soft = 10.0; }
  else { L = normalize(vec3(0.7, 0.35, -0.3)); col = vec3(0.35, 0.45, 0.6); dist = 50.0; soft = 8.0; }
}
vec3 ambient(vec3 n){ return vec3(0.03, 0.045, 0.06)*(0.5 + 0.5*n.y)*(1.0 + 3.0*uP[4]); }
vec3 env(vec3 d){
  float y = d.y;
  float cl = fbm3(vec3(d.xz/(abs(y) + 0.25)*1.6, uP[0]*0.05), 5);
  vec3 sky = mix(vec3(0.03, 0.045, 0.06), vec3(0.11, 0.14, 0.17), smoothstep(-0.05, 0.4, y));
  sky = mix(sky, vec3(0.2, 0.24, 0.28), smoothstep(0.45, 0.75, cl)*smoothstep(0.0, 0.3, y));
  sky += vec3(0.5, 0.42, 0.32)*smoothstep(0.12, 0.0, abs(y - 0.03))*smoothstep(0.2, 0.9, -d.z*0.6 + d.x*0.3);   // break on the horizon
  sky += vec3(0.25, 0.32, 0.45)*pow(max(dot(d, normalize(vec3(0.3, 0.55, 0.85))), 0.0), 12.0);                    // moon glow
  sky *= 1.0 + 6.0*uP[4]*smoothstep(0.3, 0.8, cl);
  if (y < 0.0) sky = vec3(0.012, 0.018, 0.022);
  return sky;
}
float swell(vec2 p, float t){
  float S = uP[1];
  float h = S*(0.16*sin(1.1*p.y + 1.7*t) + 0.10*sin(0.8*p.y + 0.5*p.x + 1.3*t + 1.0) + 0.06*sin(1.9*p.y - 0.9*p.x + 2.4*t + 2.0));
  float dz = p.y - uP[3]; float w = dz < 0.0 ? 0.8 : 1.5;
  h += uP[2]*(exp(-dz*dz/(w*w)) - 0.22*exp(-pow((dz + 1.9)/1.0, 2.0)))*exp(-p.x*p.x/40.0);
  return h;
}
float seaH(vec3 p){ return swell(p.xz, uP[0]) + 0.035*(fbm3(vec3(p.xz*2.6, uP[0]*0.6), 3) - 0.5)*(0.5 + uP[1]); }
vec3 shipLocal(vec3 p){
  vec3 q = p - uV[0].xyz; q.xz = rot(uV[0].w)*q.xz; q.yz = rot(uV[1].x)*q.yz; q.xy = rot(uV[1].y)*q.xy; return q;
}
float hullD(vec3 q){
  float taper = 1.0 - 0.94*smoothstep(1.4, 3.0, q.z);
  float sb = 1.0 - 0.25*smoothstep(-2.4, -3.1, q.z);
  float bl = 1.0 - 0.35*smoothstep(0.25, -0.5, q.y);                      // bilge narrows toward the keel
  float hw = 0.55*taper*sb*bl;
  vec3 r = vec3(q.x/max(hw, 0.04)*0.55, q.y - 0.02, q.z);
  float d = sdBox(r, vec3(0.55, 0.53, 3.05)) - 0.02;
  return d*max(min(taper*sb*bl, 1.0), 0.2);
}
float containers(vec3 q, out float cid){
  cid = 0.0;
  float bnd = sdBox(q - vec3(0.0, 0.8, 0.15), vec3(0.47, 0.26, 1.75));
  if (bnd > 0.1) return bnd;
  vec2 c = vec2(floor(q.x/0.235 + 2.0), floor((q.z + 1.6)/0.5));
  c = clamp(c, vec2(0.0), vec2(3.0, 6.0));
  float hgt = 1.0 + floor(h2(ivec2(c) + 11)*2.5);
  vec3 o = vec3((c.x - 1.5)*0.235, 0.55 + hgt*0.1, -1.6 + (c.y + 0.5)*0.5);
  cid = h2(ivec2(c) + 37);
  return sdBox(q - o, vec3(0.108, hgt*0.1 - 0.004, 0.235)) - 0.004;
}
float bulwark(vec3 q){
  float w = max(abs(abs(q.x) - 0.535) - 0.018, abs(q.y - 0.66) - 0.11);
  w = max(w, abs(q.z - 0.1) - 1.85);
  float port = max(abs(mod(q.z + 0.25, 0.5) - 0.25) - 0.11, abs(q.y - 0.6) - 0.055);
  return max(w, -port);
}
float streams(vec3 q){
  if (uP[10] < 0.01) return 1e3;
  float ax = abs(q.x);
  if (ax < 0.52 || q.y > 0.68 || abs(q.z - 0.1) > 1.9) return max(0.52 - ax, max(q.y - 0.68, 0.05));
  float fall = clamp(0.62 - q.y, 0.0, 1.2);
  float xc = 0.56 + 0.35*sqrt(fall) + 0.02*fbm3(q*9.0 + uP[0]*3.0, 2);
  float zc = q.z - (floor((q.z + 0.25)/0.5)*0.5);
  float d = length(vec2((ax - xc)/1.0, zc/1.4)) - 0.022*uP[10]*(1.0 + 0.9*fall)*(0.7 + 0.6*fbm3(vec3(q.y*7.0 - uP[0]*6.0, q.z*5.0, 1.0), 3));
  return max(d*0.5, -(q.y + 0.1));
}
float platform(vec3 p){
  vec3 q = p; q.xz = abs(q.xz) - vec2(0.75);
  float legs = sdCyl(q - vec3(0.0, 0.0, 0.0), 0.11, 3.3);
  float deck = sdBox(p - vec3(0.0, 3.45, 0.0), vec3(1.25, 0.16, 1.25));
  float mod1 = sdBox(p - vec3(-0.4, 3.85, -0.3), vec3(0.6, 0.25, 0.6));
  float der = sdBox(p - vec3(0.6, 4.3, 0.5), vec3(0.06, 0.7, 0.06));
  float brace = max(abs(abs(p.x) - 0.75) - 0.04, max(abs(p.y - 1.8) - 0.04, abs(p.z) - 0.75));
  return min(min(legs, deck), min(min(mod1, der), brace));
}
float building(vec3 p, out float fl){
  vec3 q = p - vec3(-2.3, 0.0, uP[3]);
  fl = floor(q.y/0.32);
  float n = uP[7];
  float d = sdBox(q - vec3(0.0, n*0.16, 0.0), vec3(0.55, max(n*0.16, 0.001), 0.55));
  return d;
}
vec2 map(vec3 p){
  vec2 res = vec2((p.y - seaH(p))*0.42, 1.0);
  if (uP[5] > 0.5){
    vec3 q = shipLocal(p);
    res.x = max(res.x, -(uP[8] > 0.5 ? max(hullD(q), q.z - 0.6) : hullD(q)) - 0.01);                  // no sea inside the hull
    float bb = sdBox(q - vec3(0.0, 0.5, 0.0), vec3(0.8, 1.3, 3.4));
    if (bb < 0.3){
      float hull = hullD(q);
      if (uP[8] > 0.5){                                    // cut-away: hollow shell, front half removed, machinery inside
        hull = max(abs(hull) - 0.03, q.z - 0.6);
        float eng = sdBox(q - vec3(0.0, -0.22, -0.4), vec3(0.28, 0.2, 0.55)) - 0.03;
        float bal = sdBox(q - vec3(0.0, -0.43, 0.25), vec3(0.4, 0.07, 1.6));
        res = opU(res, vec2(max(eng, q.z - 0.6), 7.0));
        res = opU(res, vec2(max(bal, q.z - 0.6), 8.0));
      }
      res = opU(res, vec2(hull, 2.0));
      float sup = sdBox(q - vec3(0.0, 0.98, -2.45), vec3(0.5, 0.42, 0.32)) - 0.02;
      sup = min(sup, sdBox(q - vec3(0.0, 1.43, -2.35), vec3(0.62, 0.04, 0.2)));
      sup = min(sup, sdCyl(q - vec3(0.0, 1.55, -2.65), 0.07, 0.15));
      res = opU(res, vec2(sup, 3.0));
      if (uP[11] > 0.5 && uP[8] < 0.5){ float cid; float c = containers(q, cid); if (c < res.x) res = vec2(c, 10.0 + cid); }
      res = opU(res, vec2(uP[8] > 0.5 ? max(bulwark(q), q.z - 0.6) : bulwark(q), 2.0));
      if (uP[9] > 0.001){ float wd = sdBox(q - vec3(0.0, 0.55 + uP[9]*0.5, 0.1), vec3(0.52, uP[9]*0.5, 1.88)); res = opU(res, vec2(wd, 5.0)); }
      res = opU(res, vec2(streams(q), 6.0));
    } else res = opU(res, vec2(bb, 2.0));
  }
  if (uP[6] > 0.5) res = opU(res, vec2(platform(p), 4.0));
  if (uP[7] > 0.01){ float fl; float b = building(p, fl); res = opU(res, vec2(b, 11.5)); }
  return res;
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (id < 1.5 || (id > 4.5 && id < 6.5)){
    float hh = p.y - swell(p.xz, uP[0]) + swell(p.xz, uP[0]);
    m.alb = vec3(0.004, 0.014, 0.017); m.rough = 0.07; m.spec = 1.0;
    float crest = smoothstep(0.15, 1.6, p.y);
    m.emit = vec3(0.0, 0.07, 0.065)*crest*(1.0 + 4.0*uP[4]);
    float steep = 1.0 - n.y;
    float top = uP[2] > 0.1 ? smoothstep(0.62*uP[2], 0.92*uP[2], p.y) : 1.0;
    float fn = fbm3(vec3(p.xz*3.0, uP[0]*0.4), 4);
    float foam = smoothstep(0.62, 0.8, fn + steep*0.9*top - 0.15) + 0.35*smoothstep(0.55, 0.7, fbm3(vec3(p.x*6.0, p.y*1.5, p.z*6.0), 3))*steep*(1.0 - top);
    foam = clamp(foam, 0.0, 1.0);
    m.emit += vec3(0.0, 0.10, 0.085)*steep*smoothstep(0.3, 1.6, p.y);
    if (id > 4.5){ foam = id > 5.5 ? 0.55 + 0.45*fbm3(p*18.0 - vec3(0.0, uP[0]*6.0, 0.0), 3) : 0.12*smoothstep(0.5, 0.75, fbm3(p*10.0 + uP[0]*1.5, 3)); }
    m.alb = mix(m.alb, vec3(0.75, 0.8, 0.82), foam); m.rough = mix(m.rough, 0.6, foam);
  } else if (id < 2.5){
    vec3 q = shipLocal(p);
    m.alb = q.y < 0.05 ? vec3(0.42, 0.06, 0.05) : vec3(0.05, 0.09, 0.14); m.rough = 0.4;
    if (uP[8] > 0.5 && dot(n, normalize(q*vec3(1.0, 1.0, 0.0) + 1e-4)) < 0.0) m.alb = vec3(0.5, 0.52, 0.55);
    if (abs(q.y - 0.05) < 0.02) m.alb = vec3(0.8);
    if (abs(abs(q.x) - 0.535) < 0.03 && q.y > 0.5) m.alb = vec3(0.12, 0.14, 0.16);
    m.alb *= 0.8 + 0.3*fbm3(q*8.0, 3);
  } else if (id < 3.5){
    vec3 q = shipLocal(p); m.alb = vec3(0.82, 0.83, 0.8); m.rough = 0.45;
    float win = step(0.5, fract(q.x*9.0))*smoothstep(0.03, 0.0, abs(q.y - 1.25))*step(-2.15, q.z);
    m.alb = mix(m.alb, vec3(0.02), win); m.emit = vec3(1.0, 0.8, 0.5)*win*0.9;
  } else if (id < 4.5){ m.alb = vec3(0.5, 0.48, 0.42); m.rough = 0.5; if (p.y > 3.2) m.alb = vec3(0.75, 0.4, 0.1); }
  else if (id < 7.5){ m.alb = vec3(0.25, 0.27, 0.3); m.metal = 0.25; m.rough = 0.35; m.emit = vec3(0.6, 0.3, 0.05)*0.6; }
  else if (id < 8.5){ m.alb = vec3(1.0, 0.55, 0.15); m.rough = 0.4; m.emit = vec3(1.0, 0.45, 0.1)*2.2; }
  else if (id < 9.5){ m.alb = vec3(0.65, 0.66, 0.68); m.rough = 0.5; }
  else if (id < 11.25){
    float c = id - 10.0; vec3 q = shipLocal(p);
    vec3 cols[5] = vec3[5](vec3(0.55, 0.08, 0.05), vec3(0.06, 0.2, 0.45), vec3(0.75, 0.38, 0.06), vec3(0.08, 0.35, 0.18), vec3(0.5, 0.5, 0.5));
    m.alb = cols[int(c*4.99)]; m.rough = 0.5;
    m.alb *= 0.75 + 0.25*step(0.5, fract(q.z*30.0));          // corrugation
  } else {
    float fl = floor(p.y/0.32); float edge = smoothstep(0.02, 0.0, abs(fract(p.y/0.32) - 0.0));
    m.alb = vec3(0.05, 0.12, 0.14); m.rough = 0.2; m.spec = 0.6;
    float win = step(0.5, fract((p.x + p.z)*6.0))*smoothstep(0.1, 0.06, abs(fract(p.y/0.32) - 0.5));
    m.emit = vec3(0.35, 0.95, 1.0)*(edge*1.8 + win*0.35);
  }
  return m;
}
`;
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const CYAN = RLKIT.accent, ORG = '#ffb347';
function cam(pos, tgt, fov = 34, aper = 0.0, roll = 0) { return { pos, tgt, fov, aper, roll, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
// JS copy of the GLSL swell (without ripples) so the ship rides the same waves
function swell(x, z, t, o) {
  const S = o.sea ?? 1; let h = S * (0.16 * Math.sin(1.1 * z + 1.7 * t) + 0.10 * Math.sin(0.8 * z + 0.5 * x + 1.3 * t + 1.0) + 0.06 * Math.sin(1.9 * z - 0.9 * x + 2.4 * t + 2.0));
  const dz = z - (o.rz ?? 30), w = dz < 0 ? 0.8 : 1.5; h += (o.rogue ?? 0) * (Math.exp(-dz * dz / (w * w)) - 0.22 * Math.exp(-(((dz + 1.9) / 1.0) ** 2))) * Math.exp(-x * x / 40);
  return h;
}
function ship(t, o, x = 0, z = 0, yaw = 0) {
  const c = Math.cos(yaw), s = Math.sin(yaw), at = (lx, lz) => swell(x + c * lx - s * lz, z + s * lx + c * lz, t, o);
  const hb = at(0, 2.4), hs = at(0, -2.4), hr = at(0.5, 0), hl = at(-0.5, 0);
  const y = (hb + hs + hr + hl) / 4 - 0.04, th = Math.atan2(hb - hs, 4.8) * 0.8, ph = Math.atan2(hr - hl, 1.0) * 0.5;
  return { y, V: [[x, y, z, yaw], [-th, -(o.roll ?? ph), 0, 0]] };
}
const P = (t, o = {}) => [t, o.sea ?? 1, o.rogue ?? 0, o.rz ?? 30, o.flash ?? 0, o.ship ?? 1, o.plat ?? 0, o.floors ?? 0, o.cut ?? 0, o.water ?? 0, o.drain ?? 0, o.box ?? 1];
const flash = (t, t0) => { const d = t - t0; return d < 0 || d > 0.5 ? 0 : (d < 0.06 ? d / 0.06 : Math.exp(-(d - 0.06) * 9)) * (0.6 + 0.4 * Math.sin(d * 80)); };
const G = (t, o, x, z, yaw) => { const s = ship(t, o, x, z, yaw); return { P: P(t, o), V: s.V, y: s.y }; };

// rain + scrims
RLKIT.under = (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, 'rgba(0,0,0,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 560);
  const b = ctx.createLinearGradient(0, 1380, 0, 1700); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(0.5, 'rgba(0,0,0,0.55)'); b.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = b; ctx.fillRect(0, 1380, W, 320);
};
RLKIT.ui = (ctx, t) => {
  const sc = sceneAt(RL.scenes, t); if (['heavy', 'tip', 'deck'].includes(sc.type)) return;
  ctx.save(); ctx.strokeStyle = 'rgba(200,220,235,0.22)'; ctx.lineWidth = 2;
  for (let i = 0; i < 90; i++) { const sx = (h1(i * 7.1) * W * 1.3 + t * 300) % (W * 1.3) - W * 0.15, sy = (h1(i * 3.3 + 1) * H + t * 2600) % (H + 200) - 100;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - 18, sy + 80); ctx.stroke(); }
  ctx.restore();
};
function h1(x) { const s = Math.sin(x * 127.1) * 43758.5453; return s - Math.floor(s); }

const HOOKO = { sea: 1.1 };
function hookCam(k) { return cam(lerp3([-4.2, 1.1, -7.6], [-3.4, 1.2, -6.4], k), [0.0, 1.0, 2.6], 36, 0.0, 0.03); }
RLKIT.scenes.hook = {
  sfx(sc, S) { S('thunder', 0.0); S('storm', 0.1, { gain: -8 }); S('riser', T('taller') - 0.5); },
  gl(sc, t, lt) { const o = { ...HOOKO, rogue: 2.0 + 0.6 * E(t, 0, sc.T.end), rz: 6.0 - 1.2 * E(t, 0, sc.T.end), flash: flash(t, 0.05) }; const g = G(t, o, 0, 0, 0);
    return { cam: hookCam(E(t, 0, sc.T.end)), P: g.P, V: g.V }; },
  ui(ctx, sc, t) { kinetic(ctx, t, 0.05, sc.T.end, 'TALLER', W / 2, 290, 150, { col: CYAN, bar: false }); kinetic(ctx, t, 0.3, sc.T.end, 'THAN THE SHIP?', W / 2, 410, 96, { stagger: 0.03 }); },
};
RLKIT.scenes.draupner = {
  sfx(sc, S) { S('blip', T('laser')); S('beep', T('measured')); S('stamp', T('twenty-five')); },
  gl(sc, t, lt) { const o = { sea: 0.9, rogue: 2.56 * E(t, sc.T.at, T('twenty-five')), rz: lerp(4.5, 0.0, E(t, sc.T.at, T('twenty-five'))), plat: 1, ship: 0 };
    const k = E(t, sc.T.at, sc.T.end); return { cam: cam([7.8 - 1.0 * k, 2.4, 11.5 - 1.5 * k], [0, 2.0, 0], 36, 0.0), P: P(t, o) }; },
  ui(ctx, sc, t) {
    const rz = lerp(4.5, 0.0, E(t, sc.T.at, T('twenty-five'))), hgt = swell(0, 0, t, { sea: 0.9, rogue: 2.56 * E(t, sc.T.at, T('twenty-five')), rz });
    const a = project([0, 3.28, 0]), b = project([0, hgt, 0]), on = t > T('laser') - 0.1;
    if (on) glowLine(ctx, [[a[0], a[1]], [b[0], b[1]]], E(t, T('laser') - 0.1, T('laser') + 0.3), 4, '#ff3b3b');
    stamp(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, '1 JAN 1995', W / 2, 270, { size: 76, col: CYAN, rot: -0.03, sub: 'DRAUPNER PLATFORM · NORTH SEA' });
    counter(ctx, t, T('measured') - 0.1, sc.T.end + 0.2, 0, 25.6, W / 2, 1230, 150, (v) => v.toFixed(1) + ' m', { dur: T('twenty-five') - T('measured') + 0.3, label: 'one wave' });
  },
};
RLKIT.scenes.storeys = {
  sfx(sc, S) { for (let i = 0; i < 8; i++) S('blip', sc.T.at + 0.3 + i * 0.13, { gain: -8 + i }); S('stamp', T('building of') + 0.1); },
  gl(sc, t, lt) { const o = { sea: 0.9, rogue: 2.56, rz: 0.0, plat: 1, ship: 0, floors: Math.min(8, Math.floor(1 + (t - sc.T.at - 0.25) / 0.13)) * (t > sc.T.at + 0.25 ? 1 : 0) };
    const k = E(t, sc.T.at, sc.T.end); return { cam: cam([3.2 + 0.6 * k, 1.8, 10.2 + 0.6 * k], [-1.3, 1.6, 0], 36, 0.0), P: P(t, o) }; },
  ui(ctx, sc, t) { const n = Math.min(8, Math.max(0, Math.floor(1 + (t - sc.T.at - 0.25) / 0.13)));
    counter(ctx, t, sc.T.at + 0.25, sc.T.end + 0.2, 0, 8, W / 2, 300, 170, (v) => String(Math.round(v)), { dur: 1.0, label: 'storeys of water' });
    for (let i = 0; i < n; i++) { const p = project([-2.3 + 0.6, 0.16 + 0.32 * i, 0.6]); shadowText(ctx, String(i + 1), p[0] + 30, p[1], 34, CYAN, { weight: 800 }); } },
};
RLKIT.scenes.how = {
  sfx(sc, S) { S('thunder', sc.T.at + 0.3, { gain: -4 }); },
  gl(sc, t, lt) { const o = { sea: 1.25, flash: flash(t, sc.T.at + 0.35) }; const g = G(t, o, 0, 0, 0.9); const k = E(t, sc.T.at, sc.T.end + 0.6);
    return { cam: cam([7.5 * Math.cos(0.4 + 0.3 * k), 3.6 - 0.6 * k, 7.5 * Math.sin(0.4 + 0.3 * k)], [0, 0.5, 0], 36), P: g.P, V: g.V }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'SO HOW', W / 2, 290, 150, { bar: false }); kinetic(ctx, t, sc.T.at + 0.3, sc.T.end, 'DO THEY SURVIVE?', W / 2, 410, 88, { col: CYAN, stagger: 0.025 }); },
};
RLKIT.scenes.face = {
  sfx(sc, S) { S('horn', sc.T.at + 0.2, { gain: -6 }); S('whoosh', T('face it')); },
  gl(sc, t, lt) { const yaw = lerp(1.5, 0.0, E(t, sc.T.at + 0.2, sc.T.end)); const o = { sea: 1.15 }; const g = G(t, o, 0, 0, yaw); const k = E(t, sc.T.at, sc.T.end);
    return { cam: cam([7.2 - 0.8 * k, 4.6, 6.8 - 0.6 * k], [0, 0.3, 0.0], 36), P: g.P, V: g.V }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, '1', W / 2 - 400, 330, 230, { col: CYAN, bar: false });
    kinetic(ctx, t, sc.T.at + 0.2, sc.T.end, 'FACE IT', W / 2 + 90, 330, 130, { stagger: 0.04 });
    const a = fade(t, sc.T.at + 0.3, sc.T.end); if (a > 0) { const p = project([0, 0.2, 9]), q = project([0, 0.2, 3.4]); glowLine(ctx, [[p[0], p[1]], [q[0], q[1]]], E(t, sc.T.at + 0.3, sc.T.at + 1.0), 6, '#fff', { head: true, alpha: a * 0.8 });
      shadowText(ctx, 'WAVES', p[0], p[1] - 40, 38, '#fff', { weight: 700, ls: '4px' }); } },
};
function bowFlow(side, k, y) { const pts = []; for (let i = 0; i <= 24; i++) { const z = 7 - i * 0.4; const x = side * (z > 3.0 ? 0.02 + 0.03 * (7 - z) : 0.14 + 0.62 * Math.min(1, (3.0 - z) / 2.2) + 0.15 * (3 - z) / 6); pts.push([x, y, z]); } return pts; }
RLKIT.scenes.bow = {
  sfx(sc, S) { S('splash', T('splits')); S('stamp', T('instead')); },
  gl(sc, t, lt) { const o = { sea: 1.2 }; const g = G(t, o, 0, 0, 0); const k = E(t, sc.T.at, sc.T.end);
    return { cam: cam([2.6 + 0.4 * k, 1.9 + 0.3 * k, 7.6 - 0.4 * k], [0, g.y + 0.35, 2.4], 36, 0.02), P: g.P, V: g.V }; },
  ui(ctx, sc, t) { const k = E(t, T('splits') - 0.2, T('splits') + 0.8), a = fade(t, T('splits') - 0.2, sc.T.end);
    for (const s of [-1, 1]) { const pts = bowFlow(s, 1, 0.45).map((p) => project(p)); glowLine(ctx, pts, k, 5, CYAN, { head: true, alpha: a }); }
    kinetic(ctx, t, T('pointed bow') - 0.05, sc.T.end, 'THE BOW SPLITS IT', W / 2, 290, 96, { stagger: 0.022, hi: [4, 5, 6] });
    stamp(ctx, t, T('instead') - 0.02, sc.T.end + 0.2, 'NOT THE SIDE', W / 2, 430, { size: 64, col: '#ff6b6b', rot: -0.04 }); },
};
RLKIT.scenes.heavy = {
  sfx(sc, S) { S('clunk', T('heavy at')); S('blip', T('Engines')); S('blip', T('ballast')); },
  gl(sc, t, lt) { const o = { sea: 0.45, cut: 1, roll: 0 }; const g = G(t, o, 0, 0, 0); const k = E(t, sc.T.at, sc.T.end + 1.5);
    return { cam: cam([2.4 - 0.6 * k, 1.1, 5.6 + 0.2 * k], [0, g.y - 0.1, 0.4], 36, 0.0), P: g.P, V: g.V }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, '2', W / 2 - 400, 330, 230, { col: CYAN, bar: false });
    kinetic(ctx, t, sc.T.at + 0.2, sc.T.end, 'HEAVY BOTTOM', W / 2 + 90, 330, 96, { stagger: 0.03, maxW: 740 });
    const y = ship(t, { sea: 0.45 }).y;
    pin3(ctx, t, T('Engines') - 0.1, sc.T.end + 0.2, [0.2, y - 0.2, 0.15], 'engines', { dx: 160, dy: -230 });
    pin3(ctx, t, T('ballast') - 0.1, sc.T.end + 0.2, [-0.25, y - 0.42, 0.6], 'ballast', { dx: -150, dy: 260, below: true, col: ORG }); },
};
function rollAt(t, t0) { const d = t - t0; if (d < 0) return 0; return 0.5 * Math.sin(Math.min(d, 0.45) / 0.45 * Math.PI / 2) * (d < 0.45 ? 1 : Math.exp(-(d - 0.45) * 0.9) * Math.cos((d - 0.45) * 2.6)); }
RLKIT.scenes.tip = {
  sfx(sc, S) { S('splash', T('tips') - 0.1); S('creak', T('tips') + 0.3); S('ding', T('upright')); },
  gl(sc, t, lt) { const r = rollAt(t, T('tips') - 0.15); const o = { sea: 0.45, cut: 1, roll: r }; const g = G(t, o, 0, 0, 0); const k = E(t, sc.T.at, sc.T.end);
    return { cam: cam([0.0, 1.0, 6.6 - 0.4 * k], [0, g.y + 0.1, 0.4], 36, 0.0), P: g.P, V: g.V }; },
  ui(ctx, sc, t) {
    const r = rollAt(t, T('tips') - 0.15), y = ship(t, { sea: 0.45 }).y, c = project([0, y - 0.25, 0.6]);
    const a = fade(t, sc.T.at + 0.1, sc.T.end + 0.2);
    if (a > 0) { ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = ORG; ctx.shadowColor = ORG; ctx.shadowBlur = 20; ctx.beginPath(); ctx.arc(c[0], c[1], 16, 0, TAU); ctx.fill();
      shadowText(ctx, 'WEIGHT', c[0], c[1] + 52, 32, ORG, { weight: 800, ls: '4px' });
      if (t > T('rolls back') - 0.2) { const k = E(t, T('rolls back') - 0.2, T('rolls back') + 0.6); ctx.strokeStyle = '#fff'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.shadowColor = '#fff'; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.arc(c[0], c[1] - 40, 330, -Math.PI / 2 - 0.9, -Math.PI / 2 - 0.9 + 0.9 * k); ctx.stroke(); }
      ctx.restore(); }
    kinetic(ctx, t, T('rolls back') - 0.1, sc.T.end, 'ROLLS BACK UP', W / 2, 330, 104, { col: CYAN, stagger: 0.03 });
  },
};
RLKIT.scenes.deck = {
  sfx(sc, S) { S('crash', sc.T.at + 0.15); S('splash', sc.T.at + 1.3, { gain: -6 }); S('blip', T('stay') + 0.1); S('drain', T('Holes')); },
  gl(sc, t, lt) { const water = 0.18 * (1 - E(t, T('Holes') - 0.1, sc.T.end + 0.4)) * E(t, sc.T.at - 0.1, sc.T.at + 0.5), drain = E(t, T('Holes') - 0.3, T('Holes') + 0.3) * (1 - E(t, sc.T.end, sc.T.end + 1));
    const o = { sea: 0.6, water, drain, box: 0, flash: flash(t, sc.T.at + 0.1) * 0.5 }; const g = G(t, o, 0, 0, 0); const k = E(t, sc.T.at, sc.T.end);
    return { cam: cam([3.4 - 0.3 * k, g.y + 2.3, -2.2 + 0.9 * k], [0.3, g.y + 0.35, 0.6], 36, 0.01), P: g.P, V: g.V }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, '3', W / 2 - 400, 330, 230, { col: CYAN, bar: false });
    kinetic(ctx, t, sc.T.at + 0.2, T('Holes') - 0.1, "IT DOESN'T STAY", W / 2 + 90, 330, 84, { stagger: 0.025, maxW: 740 });
    kinetic(ctx, t, T('Holes') - 0.1, sc.T.end + 0.3, 'FREEING PORTS', W / 2 + 90, 330, 92, { col: CYAN, stagger: 0.03, maxW: 740 });
    const y = ship(t, { sea: 0.6 }).y; pin3(ctx, t, T('side walls') - 0.1, sc.T.end + 0.2, [0.54, y + 0.6, 0.0], 'holes in the wall', { dx: -120, dy: 330, below: true });
    ring(ctx, t, sc.T.at + 1.1, T('Holes') + 0.2, W / 2, 800, 150, { label: 'water on deck' }); },
};
RLKIT.scenes.end = {
  sfx(sc, S) { S('thunder', sc.T.at + 0.2, { gain: -6 }); S('ding', T("can't stay")); },
  gl(sc, t, lt) { const k = E(t, sc.T.at, DURATION); const o = { ...HOOKO, rogue: 2.0 * k, rz: 6.0, flash: flash(t, sc.T.at + 0.25) }; const g = G(t, o, 0, 0, 0);
    return { P: g.P, V: g.V, cam: cam(lerp3([-6.5, 2.2, -8.5], hookCam(0).pos, k), lerp3([0, 0.6, 1.0], hookCam(0).tgt, k), 36, 0.0, 0.03 * k) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.05, DURATION + 1, 'IT CAN CLIMB ABOARD', W / 2, 290, 80, { stagger: 0.02, bar: false });
    kinetic(ctx, t, T("can't stay") - 0.1, DURATION + 1, "IT CAN'T STAY", W / 2, 410, 120, { col: CYAN, stagger: 0.035 }); },
};
