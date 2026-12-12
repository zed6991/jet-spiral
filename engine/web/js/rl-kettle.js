// Real kit: "How a Kettle Knows When to Turn Off" (shorts/kettle-off). A brushed-steel electric kettle on its power base:
// tapered body with a black collar band and power-glow line, hollow spout, C handle with the rocker switch and blue LED,
// lid with hinge and button, a blue water window with level ticks, quartz worktop and a white subway-tile backsplash.
// Inside (shown by a cutaway plane that slices the front off): a steel floor plate, the flat heating coil under it and
// refracting water. Steam is a volume plume from the spout.
'use strict';
RLKIT.accent = '#ffb347';
RLKIT.spp = 12;
RLKIT.expo = 1.5;
RLKIT.shutter = 0.5;
RLKIT.look = { bloom: 0.42, vig: 0.26, grain: 0.016, sat: 1.05, fill: 7.0, backdrop: [0.3, 0.32, 0.36] };
RLKIT.glsl = `
#define MAXT 40.0
#define STEPS 220
#define HAS_VOLUME
// uP: 0 time, 1 cut plane z (>= 2 = no cut, front z > cut removed), 2 water level y, 3 power on (LED + window glow),
//     4 coil heat, 5 steam amount, 6 disc snap (0 dished in, 1 snapped out), 7 disc heat, 8 switch popped up, 9 boil bubbles
const int NLIGHT = 4;
const vec3 DC = vec3(0.9, 0.7, -0.03);   // bimetal disc centre (in the foot of the handle)
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  if (i == 0){ L = normalize(vec3(-0.5, 0.8, 0.55)); col = vec3(3.3, 3.1, 2.8); dist = 30.0; soft = 18.0; }
  else if (i == 1){ L = normalize(vec3(0.75, 0.5, -0.6)); col = vec3(1.6, 1.8, 2.2); dist = 30.0; soft = 14.0; }
  else if (i == 2){ L = normalize(vec3(0.6, 0.2, 0.8)); col = vec3(0.5, 0.55, 0.62); dist = 30.0; soft = 10.0; }
  else { vec3 d = vec3(0.0, 0.5, 0.0) - p; dist = length(d); L = d/dist; col = vec3(1.0, 0.32, 0.08)*uP[4]*1.4/(dist*dist + 0.25); soft = 6.0; dist -= 0.1; }   // coil glow
}
vec3 ambient(vec3 n){ return vec3(0.032, 0.033, 0.038)*(0.6 + 0.4*n.y); }
vec3 env(vec3 d){
  vec3 c = vec3(0.006, 0.007, 0.009) + vec3(0.02, 0.021, 0.026)*smoothstep(-0.1, 0.6, d.y);
  if (BOUNCE == 1){
    c += vec3(2.6, 2.55, 2.45)*smoothstep(0.86, 0.9, dot(d, normalize(vec3(-0.45, 0.8, 0.4))));      // overhead softbox
    c += vec3(2.0, 2.1, 2.3)*smoothstep(0.04, 0.0, abs(d.y - 0.22))*smoothstep(0.15, 0.6, d.x);       // window strip right
    c += vec3(1.3, 1.2, 1.1)*smoothstep(0.035, 0.0, abs(d.y - 0.1))*smoothstep(-0.2, -0.6, d.x);       // strip left
    c += vec3(0.5)*smoothstep(0.3, 0.0, abs(d.y + 0.15))*smoothstep(0.0, 0.5, d.z);                    // worktop bounce
  }
  return c;
}
float sdRoundCone(vec3 p, vec3 a, vec3 b, float r1, float r2){
  vec3 ba = b - a; float l2 = dot(ba, ba), rr = r1 - r2, a2 = l2 - rr*rr, il2 = 1.0/l2;
  vec3 pa = p - a; float y = dot(pa, ba), z = y - l2; vec3 xv = pa*l2 - ba*y;
  float x2 = dot(xv, xv), y2 = y*y*l2, z2 = z*z*l2, k = sign(rr)*rr*rr*x2;
  if (sign(z)*a2*z2 > k) return sqrt(x2 + z2)*il2 - r2;
  if (sign(y)*a2*y2 < k) return sqrt(x2 + y2)*il2 - r1;
  return (sqrt(x2*a2*il2) + y*rr)*il2 - r1;
}
float sdCap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba)/dot(ba, ba), 0.0, 1.0); return length(pa - ba*h) - r; }
float rB(float y){ return 0.84 - 0.2*smoothstep(0.2, 2.3, y); }
float bodyOuter(vec3 p){                       // solid tapered body, y 0.15 .. 2.35
  vec2 d = vec2(length(p.xz) - (rB(p.y) - 0.06), abs(p.y - 1.25) - 1.04);
  return (length(max(d, 0.0)) + min(max(d.x, d.y), 0.0))*0.92 - 0.06;
}
const vec3 SPA = vec3(-0.62, 1.55, 0.0), SPB = vec3(-1.12, 2.25, 0.0);
const vec3 HC = vec3(0.78, 1.38, 0.0);
float handle(vec3 p){
  vec3 q = p - HC;
  float ring = (length(q.xy*vec2(1.0, 0.74)) - 0.6)*0.72;
  vec2 e = abs(vec2(ring, q.z)) - vec2(0.05, 0.085);
  float d = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - 0.035;
  return max(d, -q.x - 0.12);
}
vec2 map(vec3 p){
  vec2 res = vec2(p.y, 6.0);                                   // worktop
  res = opU(res, vec2(p.z + 2.6, 7.0));                         // tiled backsplash
  float cut = uP[1];
  float bnd = max(length(p.xz) - 1.6, p.y - 2.75);
  float tubeD = 1e3, discD = 1e3;
  if (bnd < 0.15){
    float ob = bodyOuter(p);
    float rho = length(p.xz);
    // steel shell with an opening under the lid
    float sh = abs(ob) - 0.022;
    sh = max(sh, -max(rho - 0.48, 2.24 - p.y));
    sh = max(sh, p.z - cut);
    res = opU(res, vec2(sh, 1.0));
    // black collar band at the foot (slightly proud) and the lid
    float band = max(ob - 0.012, abs(p.y - 0.235) - 0.085); band = max(band, p.z - cut);
    res = opU(res, vec2(band, 11.0));
    float lid = sdRCyl(p - vec3(0.0, 2.365, 0.0), 0.54, 0.04, 0.03);
    lid = min(lid, sdRCyl(p - vec3(-0.08, 2.43, 0.06), 0.14, 0.03, 0.02));                       // open button
    lid = min(lid, sdBox(p - vec3(0.5, 2.36, 0.0), vec3(0.08, 0.05, 0.17)) - 0.015);            // hinge block
    lid = max(lid, p.z - cut);
    if (SHADOWING && cut < 1.9) lid = 1e3;                     // cutaway: let light into the open kettle
    res = opU(res, vec2(lid, 2.0));
    // hollow spout (part inside the body removed)
    float sp = sdRoundCone(p, SPA, SPB, 0.21, 0.085);
    sp = max(sp, -sdRoundCone(p, SPA, SPB + (SPB - SPA)*0.2, 0.18, 0.06));
    sp = max(sp, -ob + 0.0); sp = max(sp, p.z - cut);
    res = opU(res, vec2(sp, 1.0));
    // handle + rocker switch + LED lens
    float hs = handle(p);
    if (cut < 1.9) hs = max(hs, -(hs + 0.025));                  // hollow when cut open
    float hd = max(hs, p.z - cut);
    res = opU(res, vec2(hd, 2.0));
    if (cut < 1.9){                                              // copper steam tube inside the handle + bimetal disc at its foot
      vec3 q = p - HC; q.z += 0.03;
      float tr = (length(q.xy*vec2(1.0, 0.74)) - 0.6)*0.72;
      float tube = max(length(vec2(tr, q.z)) - 0.022, -q.x - 0.12);
      res = opU(res, vec2(tube, 13.0)); tubeD = tube;
      vec3 dq = p - DC; float rr = length(dq.xy);
      float bow = mix(-0.032, 0.032, uP[6]);
      float disc = max(rr - 0.075, abs(dq.z - bow*(1.0 - rr*rr/0.0056)) - 0.007)*0.8;
      res = opU(res, vec2(disc, 12.0)); discD = disc;
    }
    vec3 sq = p - vec3(0.96, 0.4, 0.0); sq.xy = rot(0.35 - 0.45*uP[8])*sq.xy;
    float sw = sdBox(sq, vec3(0.1, 0.045, 0.085)) - 0.015;
    res = opU(res, vec2(max(sw, p.z - cut), 8.0));
    // inside: floor plate, flat coil (two turns + terminals), water
    float plate = max(rho - (rB(0.45) - 0.1), abs(p.y - 0.45) - 0.012); plate = max(plate, p.z - cut);
    res = opU(res, vec2(plate, 3.0));
    float coil = length(vec2(rho - 0.46, p.y - 0.37)) - 0.04;
    coil = min(coil, length(vec2(rho - 0.27, p.y - 0.37)) - 0.04);
    coil = min(coil, sdCap(p, vec3(0.27, 0.37, -0.02), vec3(0.46, 0.37, -0.02), 0.028));
    coil = min(coil, sdCap(p, vec3(0.55, 0.37, -0.05), vec3(0.55, 0.2, -0.05), 0.028));
    res = opU(res, vec2(coil, 4.0));
    if (cut < 1.9 && !SHADOWING && !AOING){
      float wl = uP[2];
      float wat = max(ob + 0.03, abs(p.y - 0.5*(0.465 + wl)) - 0.5*(wl - 0.465));
      wat = max(wat, p.z - cut - 0.004);
      res = opU(res, vec2(wat, 5.0));
    }
    if (uP[10] > 0.5){                                           // macro detail: only the disc and the end of its tube
      res = opU(vec2(p.y, 6.0), vec2(p.z + 2.6, 7.0)); res = opU(res, vec2(tubeD, 13.0)); res = opU(res, vec2(discD, 12.0));
    }
  } else res = opU(res, vec2(bnd, 1.0));
  // power base and cable
  float base = sdRCyl(p - vec3(0.0, 0.07, 0.0), 0.94, 0.07, 0.035);
  res = opU(res, vec2(base, 9.0));
  float cab = sdCap(p, vec3(0.3, 0.05, -1.0), vec3(0.75, 0.045, -1.8), 0.045);
  cab = min(cab, sdCap(p, vec3(0.75, 0.045, -1.8), vec3(1.6, 0.045, -2.55), 0.045));
  res = opU(res, vec2(cab, 10.0));
  return res;
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  float rho = length(p.xz), phi = atan(p.x, p.z);
  if (id < 1.5){                                               // brushed stainless steel
    float br = noise3(vec3(p.x*3.0, p.y*240.0, p.z*3.0));
    float smud = fbm3(p*2.2 + 4.0, 3);
    m.alb = vec3(0.76, 0.77, 0.79)*(0.93 + 0.07*br); m.metal = 0.85; m.rough = 0.16 + 0.07*br + 0.08*smoothstep(0.5, 0.75, smud); m.spec = 1.0;
    m.alb *= 1.0 - 0.55*smoothstep(0.008, 0.0, abs(p.y - 2.26))*step(0.5, rho);              // collar seam
    bool outer = rho > rB(p.y) - 0.05;
    if (!outer){ m.alb = vec3(0.8, 0.8, 0.82); m.metal = 0.5; m.rough = 0.3; }
    // water window with level ticks (outer skin only)
    float wc = 0.55, dphi = abs(phi - wc);
    if (outer && dphi < 0.17 && p.y > 0.55 && p.y < 2.05){
      float frame = step(0.14, dphi) + step(p.y, 0.58) + step(2.02, p.y);
      if (frame > 0.5){ m.alb = vec3(0.03); m.metal = 0.0; m.rough = 0.3; }
      else {
        bool wet = p.y < uP[2];
        m.alb = wet ? vec3(0.05, 0.11, 0.17) : vec3(0.025, 0.03, 0.035); m.metal = 0.0; m.rough = 0.05;
        m.emit = wet ? vec3(0.12, 0.45, 1.0)*0.55*uP[3] : vec3(0.0);
        if (wet && uP[9] > 0.0){                                 // rolling-boil bubbles behind the window
          vec2 u = vec2(phi*70.0, p.y*24.0 - uP[0]*7.0); vec2 c = floor(u), f = fract(u) - 0.5;
          f -= 0.3*(vec2(h2(ivec2(c)), h2(ivec2(c) + 5)) - 0.5);
          float b = smoothstep(0.3, 0.18, length(f))*step(h2(ivec2(c) + 11), 0.45*uP[9]);
          m.alb = mix(m.alb, vec3(0.75, 0.85, 0.95), b); m.emit += vec3(0.25, 0.5, 0.9)*b*0.6;
        }
        float tick = step(fract((p.y - 0.6)/0.2), 0.07)*step(phi, wc - 0.07);
        m.alb = mix(m.alb, vec3(0.85), tick); m.emit *= 1.0 - tick;
      }
    }
  } else if (id < 2.5){                                        // black plastic (lid, handle)
    float g = noise3(p*90.0);
    m.alb = vec3(0.028); m.rough = 0.32 + 0.1*g; m.spec = 0.9;
    vec3 q = p - HC;
    if (q.x > 0.3 && q.y > 0.0){ float rib = smoothstep(0.3, 0.0, abs(fract(atan(q.y, q.x)*22.0) - 0.5)); m.rough += 0.25*rib; m.alb *= 1.0 - 0.3*rib; }   // grip ribs
  } else if (id < 3.5){ m.alb = vec3(0.7, 0.71, 0.72); m.metal = 0.7; m.rough = 0.28 + 0.1*fbm3(p*12.0, 3); }      // floor plate
  else if (id < 4.5){                                          // heating coil
    float h = uP[4];
    m.alb = vec3(0.32, 0.3, 0.28); m.metal = 0.55; m.rough = 0.35;
    vec3 hot = mix(vec3(1.0, 0.18, 0.03), vec3(1.0, 0.55, 0.15), h*h);
    m.emit = hot*h*(3.5 + 1.0*sin(uP[0]*9.0 + p.x*7.0)*0.2);
  } else if (id < 5.5){ m.alb = vec3(1.0); m.ior = 1.33; m.absorb = vec3(0.28, 0.08, 0.035); m.spec = 1.0; }          // water
  else if (id < 6.5){                                          // quartz worktop: veins + random speckle
    float v = fbm3(vec3(p.x*0.7, 0.0, p.z*1.6), 5);
    m.alb = vec3(0.5, 0.49, 0.47)*(0.85 + 0.25*v);
    vec3 c = floor(p*38.0); float s = h3(ivec3(c));
    float sp = smoothstep(0.35, 0.2, length(fract(p.xz*38.0) - 0.5 - 0.3*(vec2(h3(ivec3(c) + 3), h3(ivec3(c) + 7)) - 0.5)));
    m.alb = mix(m.alb, vec3(0.12, 0.11, 0.1), sp*step(0.82, s));
    m.alb = mix(m.alb, vec3(0.8), sp*step(s, 0.06));
    m.rough = 0.18 + 0.12*fbm3(p*6.0, 3); m.spec = 0.9;
  } else if (id < 7.5){                                        // subway tiles, offset rows, per-tile tint
    vec2 u = vec2(p.x/0.5, p.y/0.25); float row = floor(u.y); u.x += 0.5*mod(row, 2.0);
    vec2 f = fract(u), cell = floor(u);
    float gr = smoothstep(0.0, 0.03, min(f.x*0.5, (1.0 - f.x)*0.5)*2.0)*smoothstep(0.0, 0.06, min(f.y, 1.0 - f.y));
    float tint = h2(ivec2(cell));
    m.alb = mix(vec3(0.2, 0.2, 0.19), vec3(0.74, 0.75, 0.73)*(0.94 + 0.08*tint), gr); m.rough = mix(0.6, 0.1, gr);
  } else if (id < 8.5){                                        // rocker switch with the LED lens on its face
    m.alb = vec3(0.03); m.rough = 0.25;
    float lens = smoothstep(0.035, 0.025, length(vec2(p.x - 0.97, p.y - 0.41)))*step(0.05, p.z);
    m.alb = mix(m.alb, vec3(0.1, 0.2, 0.35), lens); m.emit = vec3(0.2, 0.55, 1.0)*lens*3.0*uP[3];
  } else if (id < 9.5){                                        // power base: dark grey, vent slots, centre contact
    m.alb = vec3(0.05, 0.052, 0.056); m.rough = 0.4;
    float slot = step(0.6, fract(phi*18.0/TAU*2.0))*smoothstep(0.03, 0.02, abs(p.y - 0.06))*step(1.05, rho);
    m.alb *= 1.0 - 0.8*slot;
  } else if (id < 10.5){ m.alb = vec3(0.04); m.rough = 0.5; }    // cable
  else if (id > 11.5 && id < 12.5){                            // bimetal disc: brass face, steel back, glows with heat
    vec3 dq = p - DC; float rr = length(dq.xy); float bow = mix(-0.032, 0.032, uP[6]);
    bool front = dq.z - bow*(1.0 - rr*rr/0.0056) > 0.0;
    m.alb = front ? vec3(0.95, 0.66, 0.36) : vec3(0.72, 0.74, 0.77); m.metal = 0.9; m.rough = 0.22;
    m.emit = vec3(1.0, 0.35, 0.08)*uP[7]*0.9;
  } else if (id > 12.5){ m.alb = vec3(0.9, 0.62, 0.42); m.metal = 0.85; m.rough = 0.25; }   // copper steam tube
  else {                                                       // collar band with the power glow line
    m.alb = vec3(0.025); m.rough = 0.22;
    float line = smoothstep(0.012, 0.004, abs(p.y - 0.27));
    m.emit = vec3(0.15, 0.5, 1.0)*line*2.2*uP[3];
  }
  return m;
}
float steam(vec3 p){
  vec3 tip = SPB + vec3(-0.04, 0.05, 0.0);
  float h = p.y - tip.y; if (h < 0.0) return 0.0;
  float cx = tip.x - 0.22*(1.0 - exp(-h*3.0)) - 0.06*h + 0.1*sin(h*2.3 - uP[0]*1.3);
  float cz = 0.12*sin(h*1.7 + uP[0]*0.9);
  float rad = 0.07 + 0.3*h;
  float r = length(vec2(p.x - cx, p.z - cz));
  float shape = smoothstep(rad, rad*0.2, r)*smoothstep(0.0, 0.1, h)*smoothstep(2.0, 0.7, h);
  if (shape <= 0.0) return 0.0;
  float nz = fbm3(p*vec3(2.6, 1.8, 2.6) - vec3(-0.3, uP[0]*1.6, 0.0), 4);
  return shape*smoothstep(0.28, 0.68, nz)*4.0*uP[5];
}
vec4 volume(vec3 ro, vec3 rd, float tmax, float jit){
  if (uP[5] < 0.01) return vec4(0.0, 0.0, 0.0, 1.0);
  vec3 bmin = vec3(-2.3, 2.2, -1.0), bmax = vec3(-0.2, 4.6, 1.0);
  vec3 iv = 1.0/rd, ta = (bmin - ro)*iv, tb = (bmax - ro)*iv, tn = min(ta, tb), tf = max(ta, tb);
  float t0 = max(max(tn.x, tn.y), max(tn.z, 0.0)), t1 = min(min(tf.x, tf.y), min(tf.z, tmax));
  if (t1 <= t0) return vec4(0.0, 0.0, 0.0, 1.0);
  const int N = 40; float dt = (t1 - t0)/float(N);
  vec3 acc = vec3(0.0); float T = 1.0;
  for (int i = 0; i < N; i++){
    vec3 q = ro + rd*(t0 + (float(i) + jit)*dt);
    float d = steam(q);
    if (d > 0.001){ vec3 lc = vec3(1.5, 1.52, 1.58) + vec3(0.4, 0.38, 0.34)*smoothstep(2.3, 3.8, q.y); acc += T*d*lc*dt; T *= exp(-d*dt*1.3); }
    if (T < 0.02) break;
  }
  return vec4(acc, T);
}
`;
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const YEL = RLKIT.accent, RED = '#ff6a3d', BLUE = '#5fc8ff';
function cam(pos, tgt, fov = 34, aper = 0.0, roll = 0) { return { pos, tgt, fov, aper, roll, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const orb = (a, d, y) => [d * Math.sin(a), y, d * Math.cos(a)];
const shake = (t, amt) => [amt * Math.sin(t * 37), amt * Math.sin(t * 29 + 1), 0];
// film-wide state, keyed to the narration
const power = (t) => (t < T('off') ? 1 : (t >= T('Press') && t < T('Click')) ? 1 : 0);
const heat = (t) => E(t, T('red hot') - 0.5, T('red hot') + 0.6) * (1 - E(t, T('pops up'), T('pops up') + 2.0));
const steamAmt = (t) => (t < T('Hidden') ? 1 - 0.5 * E(t, T('off'), T('off') + 2) : E(t, T('bubbling') - 1.5, T('bubbling')) * (1 - 0.7 * E(t, T('Click'), T('Click') + 3)));
const boil = (t) => E(t, T('Soon') - 0.5, T('bubbling')) * (1 - E(t, T('Click'), T('Click') + 2));
// P: time, cut z, water level, power, coil heat, steam, disc snap, disc heat, switch up, boil
const P = (t, o = {}) => [t, o.cut ?? 3, 1.6, power(t), heat(t), o.steam ?? steamAmt(t), t >= T('snaps') ? 1 : 0,
  E(t, T('Steam rushes'), T('snaps')) * (1 - E(t, T('Click'), T('No brain'))), t >= T('Click') ? 1 : 0, boil(t), o.solo ?? 0];
const cutIn = (t, t0) => lerp(1.3, 0.0, E(t, t0 + 0.05, t0 + 0.6));
const SWITCH = [0.97, 0.41, 0.1], DISC = [0.9, 0.7, -0.03], HCJ = [0.78, 1.38, -0.03];
const tubePts = () => { const pts = []; for (let i = 0; i <= 40; i++) { const a = lerp(1.77, -1.62, i / 40); pts.push([HCJ[0] + 0.6 * Math.cos(a), HCJ[1] + (0.6 / 0.74) * Math.sin(a), -0.01]); } return pts; };
// animated chevrons flowing along a projected 3D path
function flow(ctx, t, t0, t1, pts3, col, o = {}) {
  const a = fade(t, t0, t1, 0.3); if (a <= 0) return;
  const pts = pts3.map((p) => project(p)); const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const tot = L[L.length - 1], gap = o.gap ?? 90, sp = o.speed ?? 220, sz = o.size ?? 26;
  ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = col; ctx.lineWidth = o.w ?? 9; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.shadowColor = col; ctx.shadowBlur = 18;
  for (let s = ((t - t0) * sp) % gap; s < tot; s += gap) {
    let i = 1; while (i < L.length - 1 && L[i] < s) i++;
    const k = (s - L[i - 1]) / Math.max(1e-3, L[i] - L[i - 1]); const x = lerp(pts[i - 1][0], pts[i][0], k), y = lerp(pts[i - 1][1], pts[i][1], k);
    const ang = Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]); const e = Math.min(1, s / 60, (tot - s) / 60);
    ctx.save(); ctx.globalAlpha *= Math.max(0, e); ctx.translate(x, y); ctx.rotate(ang);
    ctx.beginPath(); ctx.moveTo(-sz * 0.6, -sz); ctx.lineTo(sz * 0.4, 0); ctx.lineTo(-sz * 0.6, sz); ctx.stroke(); ctx.restore();
  }
  ctx.restore();
}

RLKIT.under = (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 560);
  const b = ctx.createLinearGradient(0, 1380, 0, 1700); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(0.5, 'rgba(0,0,0,0.55)'); b.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = b; ctx.fillRect(0, 1380, W, 320);
};
const HOOK0 = cam(orb(0.7, 10.0, 2.9), [0, 1.6, 0], 34);
RLKIT.scenes.hook = {
  sfx(sc, S) { S('riser', 0.05); S('hiss', 0.3, { gain: -8 }); S('click', T('off')); },
  gl(sc, t) { const k = E(t, 0, sc.T.end); return { cam: cam(orb(lerp(0.7, 0.55, k), lerp(10.0, 8.3, k), lerp(2.9, 2.3, k)), lerp3(HOOK0.tgt, [0.05, 1.5, 0], k), 34, 0.015), P: P(t) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, 0.05, sc.T.end - 0.1, 'HOW DOES IT', W / 2, 270, 118, { bar: false });
    kinetic(ctx, t, T('knows') - 0.1, sc.T.end - 0.1, 'KNOW?', W / 2, 420, 150, { col: YEL });
    const s = project(SWITCH); ring(ctx, t, T('off') - 0.1, sc.T.end + 0.2, s[0], s[1], 70, { label: 'click!' });
  },
};
RLKIT.scenes.cut = {
  sfx(sc, S) { S('paper', sc.T.at + 0.15); S('blip', T('heating')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam(orb(0.3 - 0.12 * k, 7.4 - 0.9 * k, 2.2 - 0.3 * k), [0, 1.05 - 0.1 * k, 0], 34, 0.012), P: P(t, { cut: cutIn(t, sc.T.at) }) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.1, sc.T.end, 'UNDER THE FLOOR', W / 2, 300, 108, { hi: [10, 11, 12, 13, 14], stagger: 0.025 });
    pin3(ctx, t, T('floor') - 0.25, sc.T.end, [0.3, 0.37, 0.36], 'heating coil', { dy: -150, dx: -230 });
  },
};
RLKIT.scenes.heat = {
  sfx(sc, S) { S('click', T('Press') + 0.1); S('hum', T('electricity'), { gain: -6 }); S('riser', T('red hot') - 0.5); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam(orb(0.22 - 0.1 * k, 4.6 - 0.5 * k, 1.35 - 0.1 * k), [0.15, 0.6, 0], 34, 0.01), P: P(t, { cut: 0 }) }; },
  ui(ctx, sc, t) {
    const s = project(SWITCH); ring(ctx, t, T('Press') - 0.05, T('electricity'), s[0], s[1], 60);
    kinetic(ctx, t, T('electricity') - 0.1, T('red hot') - 0.15, 'ELECTRICITY', W / 2, 300, 120, { stagger: 0.025 });
    kinetic(ctx, t, T('red hot') - 0.1, sc.T.end, 'RED HOT', W / 2, 300, 150, { col: RED, bar: false });
  },
};
RLKIT.scenes.conv = {
  sfx(sc, S) { S('blip', T('rises')); S('blip', T('sinks')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam(orb(0.08 + 0.12 * k, 6.4 - 0.4 * k, 1.8), [0, 1.05, 0], 34, 0.01), P: P(t, { cut: 0 }) }; },
  ui(ctx, sc, t) {
    const up = [], dl = [], dr = [];
    for (let i = 0; i <= 12; i++) up.push([0.0, 0.55 + 0.95 * i / 12, 0.05]);
    for (let i = 0; i <= 16; i++) { const k = i / 16, x = 0.12 + 0.42 * Math.sin(Math.min(1, k * 2.5) * Math.PI / 2), y = 1.5 - 0.95 * Math.max(0, (k - 0.25) / 0.75);
      dl.push([-x, y, 0.05]); dr.push([x, y, 0.05]); }
    flow(ctx, t, T('heats') - 0.1, sc.T.end + 0.2, up, RED, { speed: 260 });
    flow(ctx, t, T('cooler') - 0.1, sc.T.end + 0.2, dl, BLUE, { speed: 200 });
    flow(ctx, t, T('cooler') - 0.1, sc.T.end + 0.2, dr, BLUE, { speed: 200 });
    kinetic(ctx, t, T('rises') - 0.1, sc.T.end, 'HOT RISES', W / 2, 270, 112, { col: RED, bar: false });
    kinetic(ctx, t, T('sinks') - 0.1, sc.T.end, 'COOL SINKS', W / 2, 400, 112, { col: BLUE, bar: false });
  },
};
RLKIT.scenes.boil = {
  sfx(sc, S) { S('boil', sc.T.at + 0.1); S('hiss', T('bubbling'), { gain: -6 }); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); const sh = shake(t, 0.012 * boil(t));
    return { cam: cam(orb(0.62 - 0.08 * k, 7.6 - 0.6 * k, 2.4).map((v, i) => v + sh[i]), [0, 1.45, 0], 34, 0.012), P: P(t) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, T('bubbling') - 0.2, sc.T.end, 'BUBBLING', W / 2, 300, 140, { col: YEL }); },
};
RLKIT.scenes.clever = {
  sfx(sc, S) { S('riser', sc.T.at + 0.2); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end + 0.4); return { cam: cam(orb(0.95 + 0.1 * k, 6.2 - 2.4 * k, 1.9 - 0.7 * k), lerp3([0.4, 1.2, 0], [0.85, 0.75, 0], k), 34, 0.01), P: P(t) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'THE CLEVER PART', W / 2, 300, 112, { hi: [4, 5, 6, 7, 8, 9], stagger: 0.025 }); },
};
RLKIT.scenes.tube = {
  sfx(sc, S) { S('hiss', sc.T.at + 0.2, { gain: -4 }); S('blip', T('metal disc')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam(orb(0.16 + 0.05 * k, 4.8 - 0.5 * k, 1.5 - 0.2 * k), [0.72, 1.28 - 0.15 * k, 0], 34, 0.008), P: P(t, { cut: cutIn(t, sc.T.at) }) }; },
  ui(ctx, sc, t) {
    flow(ctx, t, T('Steam rushes') + 0.2, sc.T.end + 0.2, tubePts(), '#ffffff', { speed: 320, gap: 70, size: 20, w: 7 });
    kinetic(ctx, t, sc.T.at + 0.1, sc.T.end, 'STEAM TUBE', W / 2, 300, 130, { hi: [6, 7, 8, 9] });
    pin3(ctx, t, T('metal disc') - 0.1, sc.T.end, DISC, 'metal disc', { dx: -260, dy: 40 });
  },
};
RLKIT.scenes.disc = {
  sfx(sc, S) { S('ding', T('two metals')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([DISC[0] + 0.15 - 0.25 * k, DISC[1] + 0.08, 0.95 - 0.12 * k], DISC, 34, 0.004), P: P(t, { cut: 0, solo: 1 }) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, T('two metals') - 0.1, sc.T.end, 'TWO METALS', W / 2, 300, 140, { hi: [4, 5, 6, 7, 8, 9] });
    pin3(ctx, t, T('stuck') - 0.2, sc.T.end, [DISC[0] - 0.03, DISC[1] + 0.03, DISC[2] + 0.01], 'brass', { dx: -230, dy: -260 });
    pin3(ctx, t, T('stuck') - 0.05, sc.T.end, [DISC[0] + 0.07, DISC[1] - 0.02, DISC[2] - 0.006], 'steel', { dx: -160, dy: 250 });
  },
};
RLKIT.scenes.snap = {
  sfx(sc, S) { S('blip', T('grows')); S('blip', T('other')); S('riser', T('snaps') - 0.6); S('snap', T('snaps')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); const sh = shake(t, (t > T('snaps') ? 1 : 0) * 0.01 * (1 - E(t, T('snaps'), T('snaps') + 0.4)));
    return { cam: cam([DISC[0] - 0.75 + 0.25 * k + sh[0], DISC[1] + 0.12 - 0.08 * k + sh[1], 0.45 + 0.12 * k], DISC, 34, 0.004), P: P(t, { cut: 0, solo: 1 }) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, T('grows') - 0.1, T('snaps') - 0.15, 'ONE SIDE GROWS', W / 2, 300, 104, { stagger: 0.025 });
    stamp(ctx, t, T('snaps') - 0.02, sc.T.end + 0.1, 'SNAP!', W / 2, 340, { size: 150, col: YEL, rot: -0.05 });
  },
};
RLKIT.scenes.click = {
  sfx(sc, S) { S('click', sc.T.at + 0.02); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end + 0.5); return { cam: cam([SWITCH[0] + 2.2 - 0.3 * k, 1.1, 3.4 - 0.4 * k], [SWITCH[0] - 0.25, 0.7, 0], 34, 0.008), P: P(t) }; },
  ui(ctx, sc, t) { stamp(ctx, t, sc.T.at + 0.02, sc.T.end + 0.1, 'CLICK', W / 2, 360, { size: 130, col: '#ffffff', rot: 0.04 }); },
};
RLKIT.scenes.off = {
  sfx(sc, S) { S('stamp', T('cuts')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam(orb(0.25 - 0.1 * k, 6.6 - 0.4 * k, 1.8), [0, 1.0, 0], 34, 0.01), P: P(t, { cut: cutIn(t, sc.T.at) }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, T('cuts') - 0.1, sc.T.end, 'POWER OFF', W / 2, 300, 140, { hi: [6, 7, 8] }); },
};
RLKIT.scenes.end = {
  sfx(sc, S) { S('ding', T('bendy')); },
  gl(sc, t) { const k = E(t, sc.T.at, DURATION); return { cam: cam(lerp3(orb(0.5, 6.8, 2.0), HOOK0.pos, k), lerp3([0.05, 1.4, 0], HOOK0.tgt, k), 34, 0.015), P: P(t, { steam: 0.35 + 0.65 * k }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.1, DURATION + 1, 'NO BRAIN.', W / 2, 270, 104, { bar: false });
    kinetic(ctx, t, T('bendy') - 0.1, DURATION + 1, 'JUST A BENDY DISC', W / 2, 400, 100, { hi: [7, 8, 9, 10, 11], stagger: 0.025 }); },
};
