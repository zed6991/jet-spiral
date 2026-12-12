// Real kit: "How Interest Rates Cool Down Prices" (shorts/rates-dial). A miniature economy on a slate studio floor: a
// flanged copper pipe carries gold coins (money) past a glass inspection window, through a gate valve with a red cast-iron
// handwheel (the interest rate), into a little corner shop. In front: a house and a car (bought with loans). Behind: a glass
// savings jar that fills when rates rise. Closing the valve thins the coin flow and dims the shop.
'use strict';
RLKIT.accent = '#7fd3ff';
RLKIT.spp = 12;
RLKIT.expo = 1.4;
RLKIT.shutter = 0.5;
RLKIT.look = { bloom: 0.42, vig: 0.28, grain: 0.016, sat: 1.05, fill: 7.0, backdrop: [0.26, 0.3, 0.38] };
RLKIT.glsl = `
#define MAXT 50.0
#define STEPS 230
// uP: 0 time, 1 valve closed (0 open .. 1 shut), 2 wheel angle, 3 coin flow speed, 4 coin density (0..1), 5 shop lights,
//     6 jar glow, 7 house/car glow
// uV[0] jar coin stack (x, z, count, -), uV[8] (glow, y, seed, -)
const int NLIGHT = 3;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  if (i == 0){ L = normalize(vec3(-0.45, 0.8, 0.6)); col = vec3(3.3, 3.1, 2.8); dist = 30.0; soft = 16.0; }
  else if (i == 1){ L = normalize(vec3(0.8, 0.45, -0.5)); col = vec3(1.3, 1.6, 2.2); dist = 30.0; soft = 12.0; }
  else { L = normalize(vec3(0.2, 0.3, 0.95)); col = vec3(0.55, 0.55, 0.6); dist = 30.0; soft = 10.0; }
}
vec3 ambient(vec3 n){ return vec3(0.03, 0.033, 0.038)*(0.6 + 0.4*n.y); }
vec3 env(vec3 d){
  vec3 c = vec3(0.007, 0.008, 0.01) + vec3(0.022, 0.026, 0.032)*smoothstep(-0.1, 0.6, d.y);
  if (BOUNCE == 1 || THRU > 0){
    c += vec3(2.8, 2.8, 2.9)*smoothstep(0.86, 0.9, dot(d, normalize(vec3(-0.45, 0.8, 0.5))));
    c += vec3(1.6, 1.9, 2.4)*smoothstep(0.04, 0.0, abs(d.y - 0.25))*smoothstep(0.2, 0.6, d.x);
    c += vec3(1.2, 1.1, 1.0)*smoothstep(0.03, 0.0, abs(d.y - 0.1))*smoothstep(-0.2, -0.6, d.x);
  }
  return c;
}
const float PY = 0.9;      // pipe axis height
const float PR = 0.21;     // pipe radius
float relief(vec2 xz){
  float r = length(xz), a = atan(xz.y, xz.x);
  float rim = smoothstep(0.84, 0.87, r)*smoothstep(0.975, 0.945, r);
  float star = smoothstep(0.02, 0.0, r - 0.4*(0.72 + 0.28*abs(cos(a*4.0))))*smoothstep(0.08, 0.1, r);
  return 0.016*rim + 0.01*star;
}
float coin1(vec3 q){ float r = length(q.xz), a = atan(q.z, q.x);
  return sdRCyl(q, 1.0, 0.08, 0.025) + 0.004*smoothstep(0.985, 1.0, r)*sin(a*80.0) - relief(q.xz)*smoothstep(-0.03, 0.0, abs(q.y) - 0.08); }
float coin(vec3 q, float s){ return coin1(q/s)*s; }
float stackD(vec3 p, vec4 s, vec4 s2){
  float n = s.z; if (n <= 0.001) return 1e5;
  const float CS = 0.22, CH = 0.04;
  vec3 q = p - vec3(s.x, s2.y, s.y);
  float nTop = ceil(n), hgt = nTop*CH;
  float bd = sdBox(q - vec3(0.0, hgt*0.5 + 0.3, 0.0), vec3(0.3, hgt*0.5 + 0.35, 0.3)); if (bd > 0.1) return bd;
  float i0 = clamp(floor(q.y/CH), 0.0, nTop - 1.0), best = 1e5;
  for (int j = -1; j <= 1; j++){
    float ii = i0 + float(j); if (ii < 0.0 || ii > nTop - 1.0) continue;
    vec2 off = (vec2(h1(ii*13.0), h1(ii*13.0 + 1.0)) - 0.5)*0.05;
    float drop = (ii == nTop - 1.0 && fract(n) > 0.0) ? (1.0 - fract(n))*0.6 : 0.0;
    best = min(best, coin(q - vec3(off.x, ii*CH + CH*0.5 + drop, off.y), CS));
  }
  return best;
}
float flange(vec3 p, float x){
  vec3 q = p - vec3(x, PY, 0.0);
  float d = sdCyl(q.yxz, PR + 0.09, 0.035) - 0.006;
  float a = atan(q.z, q.y), sec = TAU/6.0, aa = mod(a + sec*0.5, sec) - sec*0.5;
  vec2 bq = vec2(cos(aa), sin(aa))*length(q.yz);
  d = min(d, sdCyl(vec3(bq.x - (PR + 0.055), q.x, bq.y), 0.022, 0.055) - 0.004);   // hex-ish bolt heads
  return d;
}
float roof(vec3 q, float w, float h, float l){ return max(max((h*abs(q.z) + w*q.y - h*w)/length(vec2(h, w)), -q.y), abs(q.x) - l); }
vec2 house(vec3 p){
  vec3 q = p - vec3(-2.35, 0.0, 1.35); q.xz = rot(0.35)*q.xz;
  float body = sdBox(q - vec3(0.0, 0.3, 0.0), vec3(0.38, 0.3, 0.3)) - 0.006;
  body = max(body, -sdBox(q - vec3(0.0, 0.17, 0.3), vec3(0.07, 0.12, 0.02)));                  // door recess
  vec2 r = vec2(body, 10.0);
  float rf = roof(q - vec3(0.0, 0.6, 0.0), 0.36, 0.3, 0.44);
  rf = min(rf, sdBox(q - vec3(0.2, 0.85, 0.05), vec3(0.05, 0.14, 0.05)));                         // chimney
  r = opU(r, vec2(rf, 11.0));
  return r;
}
vec2 car(vec3 p){
  vec3 q = p - vec3(-1.15, 0.0, 1.45); q.xz = rot(-0.25)*q.xz;
  float body = sdBox(q - vec3(0.0, 0.17, 0.0), vec3(0.4, 0.07, 0.17)) - 0.06;
  float cab = sdBox(q - vec3(-0.04, 0.32, 0.0), vec3(0.2, 0.06, 0.13)) - 0.05;
  body = smin(body, cab, 0.05);
  body = max(body, -max(abs(length(vec2(abs(q.x) - 0.25, q.y - 0.1)) - 0.12) - 0.01, abs(q.z) - 0.3));   // wheel arches
  vec2 r = vec2(body, 12.0);
  vec3 w = vec3(abs(q.x) - 0.25, q.y - 0.1, abs(q.z) - 0.15);
  r = opU(r, vec2(sdRCyl(w.xzy, 0.1, 0.045, 0.02), 13.0));
  return r;
}
vec2 shop(vec3 p){
  vec3 q = p - vec3(3.05, 0.0, 0.0);
  float body = sdBox(q - vec3(0.0, 0.55, 0.0), vec3(0.6, 0.55, 0.55)) - 0.008;
  body = max(body, -sdBox(q - vec3(0.0, 0.42, 0.56), vec3(0.45, 0.28, 0.03)));              // shop window recess
  vec2 r = vec2(body, 7.0);
  r = opU(r, vec2(sdBox(q - vec3(0.0, 1.14, 0.0), vec3(0.66, 0.04, 0.61)) - 0.01, 15.0));      // cornice
  vec3 a = q - vec3(0.0, 0.82, 0.68); a.yz = rot(-0.45)*a.yz;
  r = opU(r, vec2(sdBox(a, vec3(0.58, 0.012, 0.17)) - 0.004, 8.0));                         // striped awning
  r = opU(r, vec2(sdBox(q - vec3(0.0, 0.42, 0.535), vec3(0.45, 0.28, 0.01)), 9.0));          // lit window
  r = opU(r, vec2(sdBox(q - vec3(0.0, 0.98, 0.565), vec3(0.4, 0.07, 0.012)), 16.0));          // sign board
  return r;
}
vec2 map(vec3 p){
  vec2 res = vec2(p.y, 1.0);
  // pipe: copper, with a glass inspection window between the two flanges at x = -1.8 and -0.3
  vec3 pq = p - vec3(0.0, PY, 0.0); float rr = length(pq.yz);
  float tube = max(rr - PR, abs(p.x + 0.45) - 2.75);
  bool win = p.x > -1.78 && p.x < -0.32;
  if (win) tube = max(abs(rr - PR + 0.012) - 0.012, abs(p.x + 1.05) - 0.73);
  if (!(SHADOWING || AOING) || !win) res = opU(res, vec2(tube, win ? 4.0 : 2.0));
  if (abs(p.z) < 0.5 && p.y < 2.0){
    float fl = min(min(flange(p, -1.8), flange(p, -0.3)), min(flange(p, -3.1), flange(p, 1.9)));
    res = opU(res, vec2(fl, 3.0));
    for (int k = 0; k < 2; k++){                                                              // pipe stands
      float sx = k == 0 ? -2.6 : 1.35;
      float st = sdCyl(p - vec3(sx, 0.35, 0.0), 0.05, 0.35);
      st = min(st, sdRCyl(p - vec3(sx, 0.02, 0.0), 0.16, 0.02, 0.01));
      st = min(st, max(abs(length(pq.yz) - PR - 0.02) - 0.018, abs(p.x - sx) - 0.06));
      res = opU(res, vec2(st, 15.0));
    }
    // gate valve: cast body, bonnet, stem, red handwheel
    vec3 v = p - vec3(0.55, PY, 0.0);
    float body = sdRCyl(v.yxz, 0.31, 0.2, 0.06);
    body = smin(body, sdRCyl(v - vec3(0.0, 0.3, 0.0), 0.16, 0.14, 0.03), 0.06);
    body = min(body, sdCyl(v - vec3(0.0, 0.55, 0.0), 0.03, 0.14 + 0.1*uP[1]));
    res = opU(res, vec2(body, 14.0));
    vec3 w = v - vec3(0.0, 0.7 + 0.1*uP[1], 0.0); w.xz = rot(uP[2] + shutterJ()*0.0)*w.xz;
    float wheel = length(vec2(length(w.xz) - 0.34, w.y)) - 0.04;
    float sa = atan(w.z, w.x), sec = TAU/5.0, aa = mod(sa + sec*0.5, sec) - sec*0.5; vec2 sq = vec2(cos(aa), sin(aa))*length(w.xz);
    wheel = min(wheel, max(length(vec2(sq.y, w.y)) - 0.022, abs(sq.x - 0.17) - 0.17));
    wheel = min(wheel, sdCyl(w, 0.07, 0.04) - 0.01);
    for (int k = 0; k < 10; k++){ float an = float(k)*TAU/10.0; wheel = min(wheel, length(w - vec3(0.34*cos(an), 0.0, 0.34*sin(an))) - 0.05); }   // grip knobs
    res = opU(res, vec2(wheel, 6.0));
  }
  // coins rolling along the pipe (seen through the window)
  if (win && rr < PR + 0.02){
    float d = 1e5;
    float sp = uP[3], tt = uP[0];
    for (int i = 0; i < 10; i++){
      float fi = float(i);
      float u = tt*sp*0.45 + fi/10.0, cyc = floor(u);
      if (h1(cyc*17.0 + fi*3.0) > uP[4]) continue;
      float x = -1.95 + fract(u)*1.8;
      vec3 q = p - vec3(x, PY - PR + 0.135, 0.07*sin(fi*2.3));
      q.xy = rot(-x/0.12)*q.xy;
      d = min(d, coin(vec3(q.x, q.z, q.y), 0.12));
    }
    res = opU(res, vec2(d, 5.0));
  }
  if (p.z > 0.8 && p.x < -0.5) { res = opU(res, house(p)); res = opU(res, car(p)); }
  if (p.x > 2.3) res = opU(res, shop(p));
  // savings jar behind the pipe: glass shell, cork lid, coin stack inside
  vec3 j = p - vec3(-2.3, 0.0, -1.15);
  if (length(j.xz) < 0.6 && p.y < 1.2 && uP[8] < 0.5){
    float jar = abs(sdRCyl(j - vec3(0.0, 0.34, 0.0), 0.3, 0.34, 0.08)) - 0.012;
    jar = max(jar, j.y - 0.62);
    if (!(SHADOWING || AOING)) res = opU(res, vec2(jar, 4.0));
    res = opU(res, vec2(sdRCyl(j - vec3(0.0, 0.69, 0.0), 0.25, 0.07, 0.02), 17.0));
    res = opU(res, vec2(stackD(p, uV[0], uV[8]), 5.0));
  }
  return res;
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (id < 1.5){                                                   // slate tiles with seams
    vec2 c = floor(p.xz/1.2), f = fract(p.xz/1.2);
    float g = fbm3(vec3(p.x*1.4, 0.0, p.z*1.4) + vec3(c*7.0, 0.0).xzy, 5), sp = fbm3(p*18.0, 3);
    m.alb = vec3(0.11, 0.115, 0.125)*(0.75 + 0.45*g + 0.12*sp)*(0.85 + 0.3*h2(ivec2(c)));
    m.alb *= 1.0 - 0.7*smoothstep(0.012, 0.0, min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)));
    m.rough = 0.42 + 0.25*g; m.spec = 0.8;
  } else if (id < 2.5){                                            // copper pipe, oxidised in streaks
    float g = fbm3(p*vec3(1.0, 9.0, 9.0), 4), streak = noise3(vec3(p.x*30.0, p.y*2.0, p.z*2.0));
    m.metal = 1.0; m.alb = vec3(0.95, 0.55, 0.36)*(0.8 + 0.25*g + 0.05*streak);
    float ox = smoothstep(0.62, 0.82, fbm3(p*3.0 + 5.0, 4));
    m.alb = mix(m.alb, vec3(0.25, 0.42, 0.36), ox*0.55); m.metal = 1.0 - ox*0.7;
    m.rough = 0.22 + 0.12*g + 0.3*ox;
  } else if (id < 3.5){ float g = fbm3(p*12.0, 3); m.metal = 1.0; m.alb = vec3(0.78, 0.64, 0.38)*(0.85 + 0.2*g); m.rough = 0.25 + 0.15*g; }   // brass flanges
  else if (id < 4.5){ m.ior = 1.5; m.alb = vec3(1.0); m.rough = 0.0; m.absorb = vec3(0.9, 0.45, 0.3); }                                  // glass
  else if (id < 5.5){                                              // gold coins
    float wear = fbm3(p*30.0, 3);
    m.metal = 1.0; m.alb = vec3(1.0, 0.76, 0.33)*(0.9 + 0.12*wear); m.rough = 0.13 + 0.1*wear;
    m.emit = vec3(1.0, 0.7, 0.3)*uP[6]*0.25*step(p.z, -0.6);
  } else if (id < 6.5){                                            // red cast-iron handwheel, chipped paint
    float chip = smoothstep(0.7, 0.8, fbm3(p*22.0, 4)), g = fbm3(p*40.0, 2);
    m.alb = mix(vec3(0.55, 0.05, 0.03)*(0.85 + 0.25*g), vec3(0.18, 0.17, 0.16), chip); m.metal = chip; m.rough = mix(0.32, 0.5, chip);
  } else if (id < 7.5){                                            // shop: painted brick
    vec2 b = vec2(p.x*9.0 + 0.5*mod(floor(p.y*18.0), 2.0) + p.z*9.0, p.y*18.0);
    float mortar = smoothstep(0.08, 0.0, min(fract(b.x), fract(b.y))) ;
    m.alb = vec3(0.74, 0.7, 0.62)*(0.85 + 0.25*fbm3(p*7.0, 3))*(1.0 - 0.3*mortar)*(0.92 + 0.12*h2(ivec2(floor(b))));
    m.rough = 0.8;
  } else if (id < 8.5){ float st = step(0.5, fract(p.x*5.0)); m.alb = mix(vec3(0.75, 0.08, 0.06), vec3(0.9, 0.88, 0.84), st)*(0.85 + 0.2*fbm3(p*20.0, 2)); m.rough = 0.75; m.sss = 0.2; }
  else if (id < 9.5){                                              // lit shop window with shelves
    float shelf = step(0.88, fract((p.y - 0.14)*7.0));
    float goods = step(0.5, h2(ivec2(floor(p.x*14.0), floor((p.y - 0.14)*7.0))))*(1.0 - shelf);
    vec3 warm = vec3(1.0, 0.72, 0.42);
    m.alb = vec3(0.02); m.rough = 0.05; m.spec = 1.0;
    m.emit = warm*uP[5]*(0.9 + 0.8*goods - 0.6*shelf)*1.1 + vec3(0.02);
  } else if (id < 10.5){ m.alb = vec3(0.86, 0.82, 0.74)*(0.88 + 0.2*fbm3(p*9.0, 3)); m.rough = 0.8;          // house walls + glowing windows
    vec3 q = p - vec3(-2.35, 0.0, 1.35); q.xz = rot(0.35)*q.xz;
    vec2 wq = vec2(abs(q.x) - 0.2, q.y - 0.38); float wn = step(max(abs(wq.x), abs(wq.y)), 0.07)*step(0.29, abs(q.z));
    m.emit = vec3(1.0, 0.75, 0.45)*wn*(0.15 + 1.2*uP[7]);
    m.alb *= 1.0 - 0.8*wn; if (abs(q.z) > 0.29 && q.y < 0.3 && abs(q.x) < 0.07) m.alb = vec3(0.2, 0.08, 0.05);
  }
  else if (id < 11.5){ vec3 q = p; float sh = step(0.5, fract(q.y*22.0)); m.alb = vec3(0.32, 0.13, 0.1)*(0.75 + 0.2*sh + 0.15*fbm3(p*15.0, 2)); m.rough = 0.7; }   // roof tiles
  else if (id < 12.5){ m.alb = vec3(0.07, 0.25, 0.6); m.rough = 0.15; m.spec = 1.0; m.film = 0.0;                  // car paint + windows
    vec3 q = p - vec3(-1.15, 0.0, 1.45); q.xz = rot(-0.25)*q.xz; if (q.y > 0.27){ m.alb = vec3(0.02); m.rough = 0.03; }
    if (abs(q.x) > 0.43 && q.y > 0.13 && q.y < 0.2 && abs(q.z) > 0.08){ m.alb = vec3(0.1); m.emit = vec3(1.0, 0.9, 0.7)*(q.x > 0.0 ? 1.0 : 0.0)*(0.3 + uP[7]); }
  }
  else if (id < 13.5){ m.alb = vec3(0.03); m.rough = 0.7; }        // tyres
  else if (id < 14.5){ float g = fbm3(p*25.0, 3); m.alb = vec3(0.2, 0.21, 0.22)*(0.8 + 0.4*g); m.metal = 0.5; m.rough = 0.45 + 0.2*g; }   // cast-iron valve body
  else if (id < 15.5){ m.alb = vec3(0.16, 0.16, 0.17); m.metal = 0.7; m.rough = 0.35; }                 // steel stands, cornice
  else if (id < 16.5){ m.alb = vec3(0.05, 0.12, 0.08); m.rough = 0.4; vec3 q = p - vec3(3.05, 0.98, 0.0); m.emit = vec3(1.0, 0.85, 0.55)*step(0.6, h2(ivec2(floor(q.x*30.0), floor(q.y*40.0))))*step(abs(q.y), 0.04)*uP[5]*0.8; }   // sign
  else { float g = fbm3(p*30.0, 3); m.alb = vec3(0.55, 0.38, 0.22)*(0.8 + 0.3*g); m.rough = 0.8; }      // cork
  return m;
}
`;
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const BLUE = RLKIT.accent, RED = '#ff6a4d', YEL = '#ffcf5c';
function cam(pos, tgt, fov = 34, aper = 0.0) { return { pos, tgt, fov, aper, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
// valve state over the whole film: open, tighten at "interest rate goes up", squeeze at "squeeze", thermostat ending
function valve(t) {
  let v = 0.15 + 0.4 * E(t, T('interest rate') - 0.1, T('goes up') + 0.8) + 0.35 * E(t, T('squeeze') - 0.1, T('cut jobs') + 0.3);
  v -= 0.45 * E(t, T('thermostat') - 0.2, T('thermostat') + 0.8);
  v += 0.4 * E(t, T('Rates up') - 0.2, T('Rates up') + 0.4) - 0.5 * E(t, T('Rates down') - 0.2, T('Rates down') + 0.5);
  return clamp(v, 0, 1);
}
// P: time, valve, wheel angle, speed, density, shop lights, jar glow, house glow
function P(t, o = {}) { const v = valve(t); return [t, v, -v * 9, lerp(2.6, 0.5, v), lerp(1.0, 0.12, v), o.lights ?? lerp(1.1, 0.12, Math.pow(v, 2.2)), o.jar ?? 0, o.house ?? 0]; }
const jar = (t) => [[-2.3, -1.15, 4 + 10 * E(t, T('Saving pays') - 0.2, T('better too') + 0.8), 0], [], [], [], [], [], [], [], [0, 0, 2, 0]];
const WIN = [-1.05, 0.9, 0], SHOP = [3.05, 0.6, 0.55], WHEEL = [0.55, 1.65, 0];
RLKIT.under = (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, 640); g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 640);
  const b = ctx.createLinearGradient(0, 1380, 0, 1700); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(0.5, 'rgba(0,0,0,0.5)'); b.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = b; ctx.fillRect(0, 1380, W, 320);
};
function priceTag(ctx, t, t0, t1, p3, val, col = '#1d1d1d', o = {}) {
  const a = fade(t, t0, t1, 0.25); if (a <= 0) return; const [x, y, z] = project(p3); if (z <= 0) return;
  const tx = clamp(x + (o.dx ?? 0), 220, W - 300), ty = Math.max(y + (o.dy ?? -260), 600), k = spring(inv(t0, t0 + 0.6, t));
  ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(tx, ty + 45); ctx.stroke();
  ctx.translate(tx, ty); ctx.scale(k, k); font(ctx, o.size ?? 62, 900); const w = ctx.measureText(val).width + 70, h = (o.size ?? 62) * 1.55;
  ctx.fillStyle = '#f6efe0'; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 24; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 14); ctx.fill(); ctx.shadowBlur = 0;
  ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(val, 0, 4); ctx.restore();
}
// thermostat gauge: arc from blue to red with a needle
function gauge(ctx, t, t0, t1, x, y, r, v, o = {}) {
  const a = fade(t, t0, t1, 0.3); if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; card(ctx, x, y + r * 0.15, r * 2.5, r * 1.75, 0.9, { r: 30 });
  ctx.lineWidth = r * 0.18; ctx.lineCap = 'round';
  for (let i = 0; i < 40; i++) { const u = i / 40, a0 = Math.PI * (1 + u), a1 = Math.PI * (1 + (i + 1) / 40);
    ctx.strokeStyle = `rgb(${lerp(110, 255, u)},${lerp(200, 100, u)},${lerp(255, 70, u)})`; ctx.beginPath(); ctx.arc(x, y + r * 0.35, r, a0, a1 + 0.01); ctx.stroke(); }
  const ang = Math.PI * (1 + clamp(v)); ctx.strokeStyle = '#fff'; ctx.lineWidth = 8; ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 10;
  ctx.beginPath(); ctx.moveTo(x, y + r * 0.35); ctx.lineTo(x + Math.cos(ang) * r * 0.85, y + r * 0.35 + Math.sin(ang) * r * 0.85); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y + r * 0.35, 14, 0, TAU); ctx.fill();
  shadowText(ctx, 'COLD', x - r, y + r * 0.6, 30, BLUE, { weight: 800 }); shadowText(ctx, 'HOT', x + r, y + r * 0.6, 30, RED, { weight: 800 });
  if (o.label) shadowText(ctx, o.label, x, y + r * 0.75, 34, '#fff', { weight: 800, ls: '3px' });
  ctx.restore();
}
const WIDE = cam([0.9, 3.4, 8.6], [0.2, 0.75, 0.2], 38, 0.01);

RLKIT.scenes.hook = {
  sfx(sc, S) { S('water', 0.05, { gain: -6 }); S('riser', 0.2); S('stamp', T('too fast')); },
  gl(sc, t) { const k = E(t, 0, sc.T.end); return { cam: cam([5.4 - 0.5 * k, 2.1, 5.2 - 0.3 * k], [2.55, 0.75, 0.2], 36, 0.012), P: P(t), V: jar(t) }; },
  ui(ctx, sc, t) {
    const pr = 4 + Math.floor(6 * clamp(inv(0.3, sc.T.end, t)));
    priceTag(ctx, t, 0.2, sc.T.end + 0.2, [3.05, 1.18, 0.3], '$' + pr + '.00', '#c0261b', { dy: -300 });
    kinetic(ctx, t, 0.05, sc.T.end, 'PRICES TOO HOT', W / 2, 300, 112, { col: RED, bar: false, stagger: 0.03 });
  },
};
RLKIT.scenes.odd = {
  sfx(sc, S) { S('valve', sc.T.at + 0.3); S('ding', T('odd')); S('stamp', T('borrowing')); S('blip', T('expensive')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([1.4 - 0.3 * k, 2.6, 2.6 - 0.2 * k], [0.55, 1.45, 0], 34, 0.01), P: P(t), V: jar(t) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, T('borrowing') - 0.1, 'SOMETHING ODD', W / 2, 300, 112, { bar: false, stagger: 0.03 });
    kinetic(ctx, t, T('borrowing') - 0.1, sc.T.end, 'BORROWING', W / 2, 270, 124, { hi: [0, 1, 2, 3, 4, 5, 6, 7, 8], stagger: 0.03 });
    kinetic(ctx, t, T('expensive') - 0.2, sc.T.end, 'COSTS MORE', W / 2, 400, 96, { col: RED, bar: false, stagger: 0.03 });
  },
};
RLKIT.scenes.why = {
  sfx(sc, S) { S('whoosh', sc.T.at); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam(lerp3(WIDE.pos, [0.6, 3.1, 8.0], k), WIDE.tgt, 38, 0.01), P: P(t), V: jar(t) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'WHY WOULD THAT HELP?', W / 2, 300, 84, { stagger: 0.02 }); },
};
RLKIT.scenes.pipe = {
  sfx(sc, S) { S('water', sc.T.at + 0.1); S('blip', T('water')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([-0.7 - 0.3 * k, 1.75, 3.7 - 0.15 * k], [-1.05, 0.86, 0], 38, 0.006), P: P(t), V: jar(t) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'MONEY FLOWS', W / 2, 300, 120, { hi: [0, 1, 2, 3, 4], stagger: 0.03 });
    kinetic(ctx, t, T('water') - 0.15, sc.T.end, 'LIKE WATER IN A PIPE', W / 2, 420, 70, { bar: false, col: BLUE, stagger: 0.02 });
  },
};
RLKIT.scenes.loans = {
  sfx(sc, S) { S('blip', T('houses')); S('blip', T('cars')); S('stamp', T('loans')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([-1.1 + 0.2 * k, 2.1, 5.6 - 0.3 * k], [-1.75, 0.4, 1.3], 34, 0.012), P: P(t, { house: E(t, T('houses'), T('cars') + 0.4) }), V: jar(t) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'BIG THINGS', W / 2, 300, 120, { stagger: 0.03 });
    pin3(ctx, t, T('houses') - 0.1, sc.T.end, [-2.35, 0.95, 1.35], 'house', { dx: -60, dy: -260 });
    pin3(ctx, t, T('cars') - 0.1, sc.T.end, [-1.15, 0.42, 1.45], 'car', { dx: 140, dy: -380 });
    stamp(ctx, t, T('loans') - 0.05, sc.T.end + 0.1, 'BOUGHT WITH LOANS', W / 2, 460, { size: 66, col: YEL, rot: -0.03 });
  },
};
RLKIT.scenes.rate = {
  sfx(sc, S) { S('valve', T('interest rate')); S('click', T('goes up')); S('riser', T('every loan') - 0.3); S('ding', T('each month')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([1.7 - 0.4 * k, 2.3, 2.9 - 0.2 * k], [0.55, 1.35, 0], 34, 0.01), P: P(t), V: jar(t) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'INTEREST RATE', W / 2, 270, 112, { stagger: 0.03 });
    const r = 2 + 3 * E(t, T('interest rate') - 0.1, T('goes up') + 0.8);
    counter(ctx, t, sc.T.at + 0.3, sc.T.end, r, r, W / 2, 420, 120, (v) => v.toFixed(1) + '%', { dur: 0.01, col: RED });
    const pay = 1050 + 300 * E(t, T('every loan') - 0.1, T('each month') + 0.4);
    if (t > T('every loan') - 0.2) counter(ctx, t, T('every loan') - 0.2, sc.T.end, pay, pay, W / 2, 1250, 92, (v) => '$' + Math.round(v).toLocaleString('en-US') + '/mo', { dur: 0.01, label: 'example loan payment' });
  },
};
RLKIT.scenes.less = {
  sfx(sc, S) { S('water', sc.T.at, { gain: -12 }); S('blip', T('borrow less')); S('blip', T('spend less')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([-0.7 - 0.3 * k, 1.75, 3.7 - 0.15 * k], [-1.0, 0.86, 0], 38, 0.006), P: P(t), V: jar(t) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, T('borrow less') - 0.1, sc.T.end, 'BORROW LESS', W / 2, 280, 116, { col: '#fff', stagger: 0.03 });
    kinetic(ctx, t, T('spend less') - 0.1, sc.T.end, 'SPEND LESS', W / 2, 410, 96, { col: BLUE, bar: false, stagger: 0.03 });
  },
};
RLKIT.scenes.save = {
  sfx(sc, S) { S('coin', T('Saving pays') + 0.1); S('ding', T('better too')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([-1.6 - 0.3 * k, 1.5, -3.4 + 0.2 * k], [-2.3, 0.45, -1.15], 34, 0.008), P: P(t, { jar: E(t, T('better too'), T('better too') + 0.5) }), V: jar(t) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'SAVING PAYS MORE', W / 2, 300, 100, { hi: [0, 1, 2, 3, 4, 5], stagger: 0.025 }); },
};
RLKIT.scenes.cool = {
  sfx(sc, S) { S('bell', sc.T.at + 0.2); S('click', T('raising prices')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([5.2 - 0.4 * k, 2.1, 5.0 - 0.3 * k], [2.6, 0.75, 0.25], 36, 0.012), P: P(t), V: jar(t) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'FEWER SHOPPERS', W / 2, 300, 104, { stagger: 0.03 });
    priceTag(ctx, t, sc.T.at + 0.2, sc.T.end + 0.2, [3.05, 1.18, 0.3], '$10.00', '#1d1d1d', { dy: -300 });
    title(ctx, t, T('raising prices') - 0.1, sc.T.end + 0.2, 'price stops climbing', W / 2, 440, 56, { col: BLUE });
  },
};
RLKIT.scenes.cools = {
  sfx(sc, S) { S('stamp', sc.T.at + 0.12); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam(lerp3([1.6, 2.9, 7.0], [1.2, 2.7, 6.4], k), [0.8, 0.75, 0.2], 36, 0.01), P: P(t), V: jar(t) }; },
  ui(ctx, sc, t) { stamp(ctx, t, sc.T.at + 0.1, sc.T.end + 0.1, 'INFLATION COOLS', W / 2, 340, { size: 92, col: BLUE, rot: -0.04 }); },
};
RLKIT.scenes.squeeze = {
  sfx(sc, S) { S('valve', T('squeeze') - 0.05); S('stamp', T('cut jobs')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([3.3 - 0.3 * k, 2.2, 4.6 - 0.3 * k], [1.9, 0.9, 0.2], 36, 0.01), P: P(t), V: jar(t) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'SQUEEZE TOO HARD...', W / 2, 300, 96, { bar: false, stagger: 0.025 });
    stamp(ctx, t, T('cut jobs') - 0.05, sc.T.end + 0.1, 'JOBS CUT', W / 2, 470, { size: 96, col: RED, rot: 0.04 });
  },
};
RLKIT.scenes.thermo = {
  sfx(sc, S) { S('click', T('thermostat')); S('valve', T('Rates up') - 0.1); S('water', T('Rates down'), { gain: -6 }); S('ding', T('Rates down') + 0.3); },
  gl(sc, t) { const k = E(t, sc.T.at, DURATION); return { cam: cam(lerp3([2.4, 3.0, 6.2], [1.9, 2.5, 5.6], k), [0.6, 1.0, 0.1], 36, 0.01), P: P(t), V: jar(t) }; },
  ui(ctx, sc, t) {
    const v = 0.5 + 0.4 * E(t, T('Too hot') - 0.2, T('Too hot') + 0.3) - 0.4 * E(t, T('Rates up'), T('Rates up') + 0.4) - 0.4 * E(t, T('Too cold') - 0.2, T('Too cold') + 0.3) + 0.4 * E(t, T('Rates down'), T('Rates down') + 0.5);
    kinetic(ctx, t, sc.T.at + 0.05, T('Too hot') - 0.15, 'A THERMOSTAT', W / 2, 290, 116, { stagger: 0.03 });
    gauge(ctx, t, T('thermostat') - 0.1, DURATION + 1, W / 2, 470, 190, v, { label: 'ECONOMY' });
    kinetic(ctx, t, T('Too hot') - 0.1, T('Too cold') - 0.15, 'TOO HOT? RATES ↑', W / 2, 290, 96, { col: RED, bar: false, stagger: 0.025 });
    kinetic(ctx, t, T('Too cold') - 0.1, DURATION + 1, 'TOO COLD? RATES ↓', W / 2, 290, 92, { col: BLUE, bar: false, stagger: 0.025 });
  },
};
