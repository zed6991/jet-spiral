// Real kit: "How Thieves Make ATMs Spit Out Cash" (shorts/atm-jackpot). A free-standing retail ATM on a tiled floor:
//  - lower half: a thick steel safe (seamed door, bolts, dial, handle, plinth and feet) that can be cut away to show
//    its 5 cm walls in section, four cash cassettes with banknote stacks, and the dispenser (rollers, belts) on top;
//  - upper half: a thin painted cabinet (vents, seams, stickers) with a hinged front door (screen, keypad, card slot,
//    lock + key) that swings open on an ordinary PC (green board, chips, heat sink, RAM, fan, drive);
//  - a cable from the PC to the dispenser with a travelling glow pulse ("the dispenser obeys the computer");
//  - banknotes: presented from the slot, or sprayed out tumbling ("jackpotting") and settling on the floor.
// Scale: 1 unit = 10 cm. Illustrative and deliberately generic: no real brand, no method detail.
'use strict';
RLKIT.accent = '#5dffb0';
RLKIT.spp = 12;
RLKIT.shutter = 0.5;
RLKIT.expo = 1.5;
RLKIT.look = { bloom: 0.55, vig: 0.3, grain: 0.02, sat: 1.06, fill: 6.0, backdrop: [0.22, 0.25, 0.32] };
RLKIT.glsl = `
#define MAXT 140.0
#define STEPS 240
// uP: 0 t, 1 separation (upper lifted), 2 safe cut (0..1), 3 door angle (rad), 4 key in (0..1), 5 cable pulse pos (-1 off),
//     6 presented bills (0..1), 7 jackpot start time (-1 off), 8 jackpot rate (bills/s), 9 screen mode (0 idle, 1 hacked),
//     10 cabinet x-ray (0..1: thin top walls fade to a cut), 11 lock (0..1 new keypad lock shown)
const int NLIGHT = 3;
const vec3 SLOT = vec3(0.0, 7.45, 2.62);
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  dist = 80.0;
  if (i == 0){ L = normalize(vec3(-0.5, 0.8, 0.6)); col = vec3(2.9, 2.85, 2.75); soft = 12.0; }
  else if (i == 1){ L = normalize(vec3(0.9, 0.3, -0.4)); col = vec3(0.6, 0.85, 1.4); soft = 8.0; }
  else { L = normalize(vec3(0.3, 0.45, 1.0)); col = vec3(1.1, 1.0, 0.85); soft = 10.0; }
}
vec3 ambient(vec3 n){ return vec3(0.03, 0.034, 0.045)*(0.6 + 0.4*n.y); }
vec3 env(vec3 d){
  vec3 c = mix(vec3(0.02, 0.024, 0.035), vec3(0.06, 0.07, 0.1), smoothstep(-0.2, 0.6, d.y));
  if (BOUNCE == 1){
    c += vec3(2.2, 2.2, 2.3)*smoothstep(0.75, 0.92, d.y);
    c += vec3(1.4, 1.6, 2.0)*smoothstep(0.95, 0.985, dot(d, normalize(vec3(0.9, 0.3, -0.3))));
  }
  return c;
}
// ---------------------------------------------------------------- parts
float hollowBox(vec3 p, vec3 b, float th){ return max(sdBox(p, b), -sdBox(p, b - th)); }
float safeD(vec3 p, out float sub){
  sub = 0.0;
  vec3 q = p - vec3(0.0, 3.65, 0.0);
  float shell = hollowBox(q, vec3(2.8, 3.35, 2.5), 0.5);
  // front door seam + hinge-side bolts recess
  float seam = sdBox(q - vec3(0.0, 0.0, 2.5), vec3(2.45, 3.0, 0.02));
  seam = max(seam, -sdBox(q - vec3(0.0, 0.0, 2.5), vec3(2.41, 2.96, 0.05)));
  shell = max(shell, -seam);
  float d = shell;
  // dial + handle on the door
  vec3 dq = q - vec3(-1.1, 0.6, 2.62); float dial = sdCyl(dq.xzy, 0.42, 0.1) - 0.02;
  dial = max(dial, -(sdCyl((dq - vec3(0.0, 0.0, 0.1)).xzy, 0.3, 0.03)));
  vec3 hq = q - vec3(1.0, 0.6, 2.75); float handle = min(sdCyl(hq.yxz, 0.07, 0.7), min(sdCyl((hq - vec3(-0.7, 0.0, -0.12)).xzy, 0.07, 0.14), sdCyl((hq - vec3(0.7, 0.0, -0.12)).xzy, 0.07, 0.14)));
  float hw = min(dial, handle);
  if (hw < d){ d = hw; sub = 1.0; }
  // door bolts (seen in the cut): steel cylinders through the door edge
  vec3 bq = q; bq.y = abs(bq.y - 0.0); bq.y -= 1.4; bq.y = abs(bq.y) - 0.0;
  float bolts = 1e5;
  for (int i = -1; i <= 1; i++){ vec3 r = q - vec3(2.35, float(i)*1.6, 2.2); bolts = min(bolts, sdCyl(r.yxz, 0.11, 0.42)); }
  if (bolts < d){ d = bolts; sub = 2.0; }
  // plinth and feet
  float plinth = sdBox(p - vec3(0.0, 0.17, 0.0), vec3(2.65, 0.15, 2.35));
  for (int i = 0; i < 4; i++){ vec2 s = vec2(i & 1, (i >> 1) & 1)*2.0 - 1.0; plinth = min(plinth, sdCyl(p - vec3(s.x*2.3, 0.08, s.y*2.0), 0.22, 0.08)); }
  if (plinth < d){ d = plinth; sub = 3.0; }
  return d;
}
float cassD(vec3 p, out float sub){
  sub = 0.0; float d = 1e5;
  for (int i = 0; i < 4; i++){
    vec3 q = p - vec3(0.0, 1.45 + float(i)*1.25, -0.15);
    float sh = hollowBox(q, vec3(1.95, 0.55, 1.75), 0.06);
    sh = max(sh, -sdBox(q - vec3(0.0, 0.55, 0.0), vec3(1.7, 0.1, 1.5)));      // open-topped tray
    if (sh < d){ d = sh; sub = float(i); }
    float notes = sdBox(q - vec3(0.0, -0.05, 0.0), vec3(0.78, 0.42, 1.62));   // a brick of notes standing on edge
    notes = min(notes, sdBox(q - vec3(0.0, -0.05, 0.0) - vec3(0.0, 0.0, 0.0), vec3(0.78, 0.42, 1.62)));
    if (notes < d){ d = notes; sub = 10.0; }
  }
  // dispenser: block with rollers, feeding the slot
  vec3 dq = p - vec3(0.0, 6.35, 1.0);
  float disp = sdBox(dq, vec3(1.7, 0.42, 1.2)) - 0.03;
  for (int i = 0; i < 3; i++){ vec3 r = dq - vec3(0.0, 0.48, -0.7 + float(i)*0.7); disp = min(disp, sdCyl(r.yxz, 0.14, 1.5)); }
  disp = min(disp, sdBox(p - vec3(0.0, 6.95, 2.2), vec3(1.15, 0.06, 0.4)));                          // throat to the slot
  if (disp < d){ d = disp; sub = 20.0; }
  return d;
}
float pcD(vec3 p, out float sub){
  sub = 0.0;
  vec3 q = p - vec3(0.0, 10.2, -2.28);
  float board = sdBox(q, vec3(2.0, 1.75, 0.04));
  float d = board; sub = 0.0;
  // chips, CPU heat sink with fins, RAM sticks, capacitors
  float chips = min(sdBox(q - vec3(-1.2, 0.9, 0.08), vec3(0.32, 0.32, 0.05)), sdBox(q - vec3(1.3, -1.0, 0.07), vec3(0.4, 0.22, 0.04)));
  chips = min(chips, sdBox(q - vec3(-1.3, -0.6, 0.06), vec3(0.18, 0.3, 0.03)));
  vec3 hs = q - vec3(0.25, 0.3, 0.32); float fins = sdBox(hs, vec3(0.6, 0.6, 0.28));
  vec3 fq = hs; fq.x = mod(fq.x + 0.06, 0.12) - 0.06; fins = max(fins, abs(fq.x) - 0.025);
  fins = min(fins, sdBox(hs - vec3(0.0, 0.0, -0.22), vec3(0.62, 0.62, 0.06)));
  float ram = 1e5; for (int i = 0; i < 2; i++) ram = min(ram, sdBox(q - vec3(1.35 + float(i)*0.28, 0.6, 0.35), vec3(0.04, 0.9, 0.3)));
  float caps = 1e5; for (int i = 0; i < 4; i++) caps = min(caps, sdCyl((q - vec3(-0.5 + float(i)*0.22, -1.2, 0.18)).xzy, 0.08, 0.13));
  float d2 = min(chips, min(ram, caps)); if (d2 < d){ d = d2; sub = 1.0; }
  if (fins < d){ d = fins; sub = 2.0; }
  // fan on the heat sink
  vec3 fan = hs - vec3(0.0, 0.0, 0.34); float fd = sdCyl(fan.xzy, 0.55, 0.06);
  float ang = atan(fan.y, fan.x) + uP[0]*9.0 + shutterJ()*0.6;
  fd = max(fd, -max(length(fan.xy) - 0.53, -(abs(fract(ang*7.0/TAU) - 0.5) - 0.18)*length(fan.xy)));
  if (fd < d){ d = fd; sub = 3.0; }
  // a hard drive on the cabinet floor
  float hdd = sdBox(p - vec3(-1.4, 8.15, -0.8), vec3(0.55, 0.12, 0.75)) - 0.02;
  if (hdd < d){ d = hdd; sub = 4.0; }
  return d;
}
float cableD(vec3 p){
  // PC -> down the back wall -> through the safe roof -> dispenser
  vec3 a = vec3(1.1, 8.6, -2.15), b = vec3(1.1, 6.85, -2.15), c = vec3(0.9, 6.85, 0.2);
  vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba)/dot(ba, ba), 0.0, 1.0); float d = length(pa - ba*h);
  vec3 pb = p - b, cb = c - b; float h2 = clamp(dot(pb, cb)/dot(cb, cb), 0.0, 1.0); d = min(d, length(pb - cb*h2));
  return d - 0.07;
}
float cablePos(vec3 p){         // 0..1 along the cable
  float y = clamp((8.6 - p.y)/1.75, 0.0, 1.0);
  float z = clamp((p.z + 2.15)/2.35, 0.0, 1.0);
  return p.y > 6.95 ? y*0.45 : 0.45 + 0.55*z;
}
float doorAng(){ return uP[3]; }
vec3 doorLocal(vec3 p){         // hinged on the left front edge of the upper cabinet
  vec3 q = p - vec3(-2.8, 0.0, 2.55);
  q.xz = rot(doorAng())*q.xz;
  return q - vec3(2.8, 0.0, 0.0);
}
float doorD(vec3 q, out float sub){
  sub = 0.0;
  vec3 c = q - vec3(0.0, 10.45, 0.0);
  float d = sdBox(c, vec3(2.8, 2.55, 0.06)) - 0.01;
  // screen bezel recess + screen, keypad buttons, card slot, receipt slot, lock
  float bez = sdBox(c - vec3(0.0, 1.0, 0.1), vec3(1.75, 1.2, 0.07)) - 0.02;
  d = min(d, bez);
  float scr = sdBox(c - vec3(0.0, 1.0, 0.195), vec3(1.5, 0.98, 0.012));
  if (scr < d){ d = scr; sub = 1.0; }
  vec3 kq = c - vec3(0.35, -1.25, 0.12); kq.xy -= vec2(-0.6, -0.45);
  vec2 cell = clamp(floor(kq.xy/0.36 + 0.5), vec2(-2.0, -1.0), vec2(1.0, 2.0)); vec3 kk = kq - vec3(cell*0.36, 0.0);
  float keys = sdBox(kk, vec3(0.13, 0.12, 0.04)) - 0.02;
  keys = max(keys, sdBox(c - vec3(0.35, -1.25, 0.12), vec3(0.8, 0.9, 0.3)));
  if (keys < d){ d = keys; sub = 2.0; }
  float card = sdBox(c - vec3(-1.6, -1.15, 0.14), vec3(0.42, 0.22, 0.1)) - 0.03;
  card = max(card, -sdBox(c - vec3(-1.6, -1.15, 0.24), vec3(0.3, 0.025, 0.1)));
  if (card < d){ d = card; sub = 3.0; }
  float lock = sdCyl((c - vec3(2.35, 2.05, 0.08)).xzy, 0.13, 0.06);
  if (lock < d){ d = lock; sub = 4.0; }
  if (uP[11] > 0.01){                                                            // upgraded keypad lock
    float kpad = sdBox(c - vec3(2.25, 1.55, 0.1), vec3(0.32, 0.42, 0.06)*uP[11]) - 0.02;
    if (kpad < d){ d = kpad; sub = 6.0; }
  }
  return d;
}
float keyD(vec3 p){
  if (uP[4] < 0.01) return 1e5;
  vec3 q = doorLocal(p) - vec3(2.35, 12.5, 0.14 + 0.5*(1.0 - uP[4]));
  float blade = sdBox(q - vec3(0.0, 0.0, -0.08), vec3(0.03, 0.06, 0.2));
  float bow = sdCyl((q - vec3(0.0, 0.0, 0.28)).yzx, 0.2, 0.025) - 0.01;
  bow = max(bow, -sdCyl((q - vec3(0.0, 0.08, 0.28)).yzx, 0.06, 0.1));
  return min(blade, bow);
}
float upperD(vec3 p, out float sub){
  sub = 0.0;
  vec3 q = p - vec3(0.0, 10.45, 0.0);
  float th = 0.07;
  float shell = max(sdBox(q, vec3(2.8, 2.55, 2.5)), -sdBox(q - vec3(0.0, 0.0, 0.1), vec3(2.8 - th, 2.55 - th, 2.5)));
  if (uP[10] > 0.001) shell = max(shell, p.z - mix(3.0, -1.5, uP[10]));
  // side vents
  vec3 v = q; v.x = abs(v.x) - 2.8; v.y = mod(v.y + 1.5 + 0.09, 0.18) - 0.09;
  float vent = max(sdBox(v, vec3(0.05, 0.035, 1.1)), abs(q.y + 1.2) - 0.75);
  shell = max(shell, -vent);
  float d = shell;
  // header sign
  float head = sdBox(p - vec3(0.0, 13.55, 0.15), vec3(2.85, 0.55, 2.4)) - 0.04;
  if (head < d){ d = head; sub = 1.0; }
  // presenter strip with the cash slot (fixed, below the door)
  float pres = sdBox(p - vec3(0.0, 7.45, 2.5), vec3(2.8, 0.45, 0.1));
  pres = max(pres, -sdBox(p - SLOT, vec3(1.0, 0.07, 0.4)));
  float lip = max(sdBox(p - SLOT - vec3(0.0, 0.0, 0.08), vec3(1.12, 0.16, 0.08)), -sdBox(p - SLOT, vec3(1.0, 0.07, 0.4)));
  pres = min(pres, lip);
  if (pres < d){ d = pres; sub = 2.0; }
  return d;
}
// banknotes
float billBox(vec3 q){ return sdBox(q, vec3(0.78, 0.008, 0.33)) - 0.004; }
vec3 BILLQ; float BILLI;
float billsD(vec3 p){
  float d = 1e5;
  if (uP[6] > 0.001){                                     // a short stack being presented
    vec3 q = p - SLOT - vec3(0.0, 0.0, -0.3 + 0.75*uP[6]); q.xz = q.zx;
    for (int i = 0; i < 4; i++){ float b = billBox(q - vec3(0.0, -0.045 + float(i)*0.03, 0.0)); if (b < d){ d = b; BILLQ = q; BILLI = float(i); } }
  }
  float t0 = uP[7];
  if (t0 >= 0.0 && p.z > 1.6 && p.y < 14.0 && abs(p.x) < 14.0){
    float dt = uP[0] - t0, rate = uP[8];
    for (int i = 0; i < 44; i++){
      float fi = float(i), ts = fi/rate, a = dt - ts;
      if (a < 0.0) break;
      vec3 r = vec3(h1(fi*3.1), h1(fi*7.3 + 1.0), h1(fi*5.9 + 2.0));
      vec3 v = vec3((r.x - 0.5)*5.0, 2.2 + 2.6*r.y, 3.8 + 3.2*r.z);
      float g = 9.0;
      // flight time to the floor
      float y0 = SLOT.y, tl = (v.y + sqrt(v.y*v.y + 2.0*g*(y0 - 0.03)))/g;
      float aa = min(a, tl);
      vec3 pos = SLOT + vec3(v.x*aa, v.y*aa - 0.5*g*aa*aa, v.z*aa*(1.0 - 0.12*aa));
      pos.x += 0.4*sin(aa*5.0 + fi)*aa; pos.y = max(pos.y, 0.03);
      if (length(p - pos) > 1.0) continue;
      vec3 q = p - pos;
      float landed = step(tl, a);
      float spin = aa*(4.0 + 6.0*r.x), yaw = fi*1.7 + aa*(2.0 + 3.0*r.z);
      q.xz = rot(yaw)*q.xz;
      q.xy = rot(spin*(1.0 - landed) + landed*0.04)*q.xy;
      q.yz = rot(spin*0.6*(1.0 - landed))*q.yz;
      q.y += 0.06*sin(q.x*3.0 + aa*14.0)*(1.0 - landed);             // flutter: the note bends as it flies
      float b = billBox(q);
      if (b < d){ d = b; BILLQ = q; BILLI = fi + 10.0; }
    }
  }
  return d;
}
float floorD(vec3 p){ return p.y; }
float SUB;
vec2 map(vec3 p){
  float s; SUB = 0.0;
  vec2 r = vec2(floorD(p), 1.0);
  float zc = mix(30.0, 0.9, uP[2]);
  float sd = safeD(p, s); if (uP[2] > 0.001) sd = max(sd, p.z - zc);
  if (sd < r.x){ r = vec2(sd, 2.0); SUB = s; }
  if (uP[2] > 0.001 || uP[5] >= 0.0 || uP[6] > 0.0){
    float cd = cassD(p, s); if (cd < r.x){ r = vec2(cd, 3.0); SUB = s; }
  }
  vec3 u = p - vec3(0.0, uP[1], 0.0);
  float ud = upperD(u, s); if (ud < r.x){ r = vec2(ud, 4.0); SUB = s; }
  float dd = doorD(doorLocal(u), s); if (dd < r.x){ r = vec2(dd, 5.0); SUB = s; }
  if (uP[3] > 0.02 || uP[10] > 0.001 || uP[5] >= 0.0){
    float pd = pcD(u, s); if (pd < r.x){ r = vec2(pd, 6.0); SUB = s; }
  }
  if (uP[5] >= 0.0){ float c = cableD(p); if (c < r.x){ r = vec2(c, 7.0); } }
  float kd = keyD(u); if (kd < r.x) r = vec2(kd, 8.0);
  float bd = billsD(p); if (bd < r.x) r = vec2(bd, 9.0);
  return r;
}
vec3 noteCol(vec3 q, float i){
  // banknote face: pale green paper, darker border, oval portrait, serial and denomination marks (generic, no real design)
  vec2 uv = q.xz/vec2(0.78, 0.33);
  vec3 c = mix(vec3(0.72, 0.8, 0.66), vec3(0.82, 0.86, 0.74), noise3(vec3(uv*6.0, i)));
  float border = step(0.88, abs(uv.x)) + step(0.8, abs(uv.y));
  c = mix(c, vec3(0.3, 0.45, 0.32), clamp(border, 0.0, 1.0)*0.8);
  float oval = length((uv - vec2(-0.1, 0.0))/vec2(0.28, 0.6));
  c = mix(c, vec3(0.38, 0.5, 0.4), smoothstep(1.0, 0.92, oval)*(0.5 + 0.5*noise3(vec3(uv*20.0, i))));
  c = mix(c, vec3(0.25, 0.38, 0.28), smoothstep(0.1, 0.0, length(uv - vec2(0.7, 0.55)) - 0.08));
  c = mix(c, vec3(0.25, 0.38, 0.28), step(0.5, fract(uv.x*14.0))*step(abs(uv.y + 0.6), 0.06)*step(0.35, uv.x));
  return c;
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  float wear = fbm3(p*3.0, 3);
  if (id < 1.5){                                            // polished concrete tiles
    vec2 g = p.xz/6.0; vec2 f = abs(fract(g) - 0.5);
    float seam = smoothstep(0.495, 0.5, max(f.x, f.y));
    float hc = h2(ivec2(floor(g)));
    m.alb = vec3(0.32, 0.31, 0.3)*(0.8 + 0.25*hc + 0.3*fbm3(vec3(p.xz*0.4, 1.0), 4));
    m.alb *= 1.0 - 0.6*seam;
    m.alb = mix(m.alb, vec3(0.18, 0.17, 0.16), 0.5*smoothstep(0.55, 0.75, fbm3(vec3(p.xz*0.15, 3.0), 3)));  // old stains
    m.rough = 0.25 + 0.35*fbm3(vec3(p.xz*0.7, 5.0), 3) + 0.3*seam;
  } else if (id < 2.5){                                     // safe
    vec3 paint = vec3(0.13, 0.14, 0.16);
    m.alb = paint*(0.85 + 0.3*wear); m.rough = 0.45 + 0.2*wear;
    if (uP[2] > 0.001 && p.z > mix(30.0, 0.9, uP[2]) - 0.02){ m.alb = vec3(0.55, 0.56, 0.58)*(0.85 + 0.2*noise3(p*30.0)); m.rough = 0.3; }   // raw steel in section
    if (SUB > 0.5 && SUB < 1.5){ m.alb = vec3(0.6, 0.6, 0.62); m.rough = 0.22; }
    if (SUB > 1.5 && SUB < 2.5){ m.alb = vec3(0.68, 0.66, 0.6); m.rough = 0.2; }
    if (SUB > 2.5){ m.alb = vec3(0.05); m.rough = 0.6; }
    // scuffed edges and a stencilled hazard band
    vec3 q = p - vec3(0.0, 3.65, 0.0); vec3 e = abs(q) - vec3(2.8, 3.35, 2.5);
    vec3 ee = smoothstep(-0.06, 0.0, e);
    float edge = clamp(ee.x*ee.y + ee.y*ee.z + ee.x*ee.z, 0.0, 1.0);          // only where two faces meet
    m.alb = mix(m.alb, vec3(0.3, 0.3, 0.32), edge*smoothstep(0.5, 0.7, noise3(p*6.0)));
    m.alb *= 0.9 + 0.1*smoothstep(0.3, 0.7, fbm3(p*vec3(1.0, 6.0, 1.0), 3));            // faint vertical streaks
  } else if (id < 3.5){                                     // cassettes, notes, dispenser
    if (SUB < 3.5){ m.alb = vec3(0.12, 0.13, 0.15)*(0.9 + 0.2*wear); m.rough = 0.35;
      float lab = step(abs(p.x), 0.9)*step(abs(p.y - (1.45 + SUB*1.25) + 0.25), 0.1);
      m.alb = mix(m.alb, SUB < 1.5 ? vec3(0.9, 0.7, 0.15) : SUB < 2.5 ? vec3(0.2, 0.55, 0.9) : vec3(0.85, 0.3, 0.3), lab); }
    else if (SUB < 15.0){                                   // edge-on stack: thin paper layers
      float layers = 0.5 + 0.5*sin(p.x*260.0);
      m.alb = mix(vec3(0.55, 0.65, 0.5), vec3(0.78, 0.83, 0.7), layers)*(0.85 + 0.2*noise3(p*8.0)); m.rough = 0.8;
      if (abs(n.y) > 0.8) m.alb = noteCol(vec3(p.z*0.48, 0.0, p.x*0.4), 1.0);
    } else { m.alb = vec3(0.08, 0.085, 0.09); m.rough = 0.4;
      if (length(vec2(p.y - 6.83, 0.0)) < 0.2 && abs(p.x) < 1.5) { m.alb = vec3(0.04); m.rough = 0.8; } }   // rubber rollers
  } else if (id < 4.5){                                     // upper cabinet
    vec3 paint = vec3(0.16, 0.24, 0.42);
    m.alb = paint*(0.85 + 0.25*wear); m.rough = 0.35 + 0.15*wear;
    if (SUB > 0.5 && SUB < 1.5){ m.alb = vec3(0.07, 0.08, 0.1); m.rough = 0.25;
      float band = smoothstep(0.42, 0.38, abs(p.y - uP[1] - 13.55))*step(p.z, 2.6)*step(2.5, p.z);
      m.emit = vec3(0.2, 1.0, 0.65)*1.8*step(2.52, p.z)*smoothstep(0.35, 0.3, abs(p.y - uP[1] - 13.55))*(0.9 + 0.1*sin(uTime*2.0)); }
    if (SUB > 1.5){ m.alb = vec3(0.5, 0.52, 0.55)*(0.9 + 0.1*noise3(vec3(p.x*30.0, p.y*2.0, 1.0))); m.rough = 0.3;      // brushed presenter
      if (length(max(abs(p - SLOT) - vec3(1.0, 0.07, 0.4), 0.0)) < 0.01 || (abs(p.x) < 1.0 && abs(p.y - SLOT.y) < 0.075)){ m.alb = vec3(0.02); m.emit = vec3(0.2, 1.0, 0.6)*0.6*(0.5 + 0.5*sin(uTime*4.0)); } }
    // stickers on the side
    if (abs(p.x) > 2.75 && SUB < 0.5){ vec2 st = vec2(p.z - 0.6, p.y - uP[1] - 11.6); if (abs(st.x) < 0.9 && abs(st.y) < 0.55){ m.alb = vec3(0.85, 0.85, 0.8); m.rough = 0.5;
      if (abs(st.y - 0.25) < 0.08) m.alb = vec3(0.1, 0.5, 0.35); } }
  } else if (id < 5.5){                                     // door
    vec3 q = doorLocal(p - vec3(0.0, uP[1], 0.0)) - vec3(0.0, 10.45, 0.0);
    m.alb = vec3(0.5, 0.52, 0.55)*(0.9 + 0.1*noise3(vec3(q.x*30.0, q.y*2.0, 1.0))); m.rough = 0.3;
    if (SUB > 0.5 && SUB < 1.5){                            // screen UI
      vec2 uv = (q.xy - vec2(0.0, 1.0))/vec2(1.5, 0.98);
      m.alb = vec3(0.02); m.rough = 0.08;
      vec3 bg = mix(vec3(0.05, 0.25, 0.45), vec3(0.08, 0.4, 0.6), uv.y*0.5 + 0.5);
      float btn = step(abs(abs(uv.x) - 0.62), 0.3)*step(abs(fract(uv.y*2.0 + 0.5) - 0.5), 0.18)*step(uv.y, 0.4);
      vec3 ui = bg + vec3(0.6, 0.85, 1.0)*btn*0.6 + vec3(1.0)*step(abs(uv.y - 0.72), 0.06)*step(abs(uv.x), 0.5)*0.8;
      if (uP[9] > 0.5){                                     // takeover: glitchy green code
        float row = floor(uv.y*14.0), col = floor(uv.x*24.0);
        float ch = step(0.45, h2(ivec2(int(col), int(row) + int(uTime*12.0))));
        ui = vec3(0.0, 0.08, 0.03) + vec3(0.2, 1.0, 0.5)*ch*step(abs(fract(uv.y*7.0) - 0.5), 0.3)*0.9;
      }
      m.emit = ui*2.2;
    }
    if (SUB > 1.5 && SUB < 2.5){ m.alb = vec3(0.7, 0.72, 0.75); m.rough = 0.25; }
    if (SUB > 2.5 && SUB < 3.5){ m.alb = vec3(0.08); m.rough = 0.3; m.emit = vec3(0.1, 0.9, 0.5)*0.4*step(abs(q.y + 1.15), 0.04); }
    if (SUB > 3.5 && SUB < 4.5){ m.alb = vec3(0.72, 0.6, 0.3); m.rough = 0.25; }
    if (SUB > 5.5){ m.alb = vec3(0.06); m.rough = 0.3; m.emit = vec3(0.2, 1.0, 0.6)*0.8*step(0.5, fract(q.y*6.0))*step(abs(q.x - 2.25), 0.2); }
    if (n.z < -0.5){ m.alb = vec3(0.35, 0.36, 0.38); m.rough = 0.5; }    // inside of the door
  } else if (id < 6.5){                                     // PC
    vec3 q = p - vec3(0.0, uP[1], 0.0) - vec3(0.0, 10.2, -2.28);
    if (SUB < 0.5){ m.alb = vec3(0.05, 0.28, 0.12)*(0.85 + 0.25*noise3(p*12.0)); m.rough = 0.35;
      float tr = step(0.5, fract(q.x*9.0 + floor(q.y*5.0)*0.37))*step(abs(fract(q.y*5.0) - 0.5), 0.04);
      m.alb = mix(m.alb, vec3(0.75, 0.6, 0.25), tr*0.7); }                        // copper traces
    else if (SUB < 1.5){ m.alb = vec3(0.04); m.rough = 0.3; }
    else if (SUB < 2.5){ m.alb = vec3(0.62, 0.64, 0.68); m.rough = 0.28; }
    else if (SUB < 3.5){ m.alb = vec3(0.06); m.rough = 0.4; }
    else { m.alb = vec3(0.5, 0.52, 0.55); m.rough = 0.3; }
  } else if (id < 7.5){                                     // cable + pulse
    m.alb = vec3(0.04); m.rough = 0.4;
    if (uP[5] >= 0.0){ float s = cablePos(p); m.emit = vec3(0.2, 1.0, 0.6)*(0.25 + 10.0*exp(-pow((s - fract(uP[5]))/0.06, 2.0))); }
  } else if (id < 8.5){ m.alb = vec3(0.75, 0.62, 0.3); m.rough = 0.2; }
  else {                                                    // banknote
    m.alb = noteCol(BILLQ, BILLI); m.rough = 0.75; m.sss = 0.3; m.sssCol = vec3(0.8, 0.9, 0.75);
  }
  return m;
}
`;

// ---------------------------------------------------------------- JS
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const AC = RLKIT.accent, RED = '#ff6b6b', GOLD = '#ffd166';
function cam(pos, tgt, fov = 34, aper = 0.0, roll = 0) { return { pos, tgt, fov, aper, roll, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const orb = (r, a, y, tgt) => [tgt[0] + Math.sin(a) * r, y, tgt[2] + Math.cos(a) * r];
// P: t, sep, cut, door, key, pulse, present, jack0, rate, screen, xray, lock
function AT(t, o = {}) {
  return { P: [t, o.sep ?? 0, o.cut ?? 0, o.door ?? 0, o.key ?? 0, o.pulse ?? -1, o.present ?? 0, o.jack ?? -1, o.rate ?? 9, o.hack ?? 0, o.xray ?? 0, o.lock ?? 0], V: [[0, 0, 0, 0]], id: 0 };
}
RLKIT.under = (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, 620); g.addColorStop(0, 'rgba(6,8,14,0.62)'); g.addColorStop(1, 'rgba(6,8,14,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 620);
  const b = ctx.createLinearGradient(0, 1360, 0, 1700); b.addColorStop(0, 'rgba(6,8,14,0)'); b.addColorStop(0.5, 'rgba(6,8,14,0.55)'); b.addColorStop(1, 'rgba(6,8,14,0)'); ctx.fillStyle = b; ctx.fillRect(0, 1360, W, 340);
};
function chip(ctx, t, t0, t1, s, x, y, o = {}) {
  const a = fade(t, t0, t1, 0.25); if (a <= 0) return;
  const k = ease.out(clamp(inv(t0, t0 + 0.4, t))), size = o.size ?? 40;
  ctx.save(); ctx.globalAlpha *= a; font(ctx, size, 700); ctx.letterSpacing = '3px';
  const w = ctx.measureText(s).width + size * 1.3, h = size * 1.75;
  ctx.translate(x, y + (1 - k) * 30);
  ctx.fillStyle = 'rgba(6,12,18,0.74)'; ctx.strokeStyle = o.col ?? AC; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = o.col ?? AC; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, 0, 3);
  ctx.restore();
}

// ---------------------------------------------------------------- scenes
const MID = [0, 7.2, 0];
let JACK_HOOK = 0.15;
RLKIT.scenes.hook = {
  sfx(sc, S) { S('cash', 0.05); S('flutter', 0.5); S('stamp', T('their cash') + 0.05); S('beep', T('No card') - 0.05); S('alarm', T('needed') + 0.2, { gain: -8 }); },
  gl(sc, t) { const k = E(t, 0, sc.T.end + 0.5);
    return { cam: cam(lerp3(orb(30, 0.42, 6.0, MID), orb(26, 0.3, 5.0, MID), k), lerp3(MID, [0, 6.4, 1.0], k), 34, 0.05), ...AT(t, { jack: JACK_HOOK, rate: 10, hack: 1 }) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, 0.05, sc.T.end + 0.1, 'FREE CASH?', W / 2, 290, 140, { col: AC, barCol: AC, stagger: 0.03 });
    chip(ctx, t, T('No card') - 0.1, sc.T.end + 0.1, 'NO CARD NEEDED', W / 2, 420, { size: 38, col: '#ffffff' });
  },
};
RLKIT.scenes.two = {
  sfx(sc, S) { S('whoosh', sc.T.at); S('clunk', T('two') - 0.1); S('blip', T('boxes') + 0.05); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.2, sc.T.end + 0.4), sep = 3.2 * ease.out(clamp(inv(T('two') - 0.3, T('two') + 0.6, t)));
    return { cam: cam(lerp3(orb(34, -0.55, 9.0, MID), orb(31, -0.4, 8.2, MID), k), [0, 8.0, 0], 34, 0.02), ...AT(t, { sep }) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, sc.T.end + 0.1, 'TWO BOXES', W / 2, 290, 140, { stagger: 0.03 });
    pin3(ctx, t, T('boxes') - 0.1, sc.T.end + 0.2, [2.8, 13.6, 2.5], 'computer', { dx: -230, dy: 90, size: 40, col: AC });
    pin3(ctx, t, T('boxes') + 0.1, sc.T.end + 0.2, [2.8, 3.0, 2.5], 'safe', { dx: -220, dy: 160, below: true, size: 40, col: GOLD });
  },
};
RLKIT.scenes.safe = {
  sfx(sc, S) { S('clunk', sc.T.at + 0.2); S('riser', T('heavy') - 0.4); S('stamp', T('steel') + 0.05); S('cash', T('money') - 0.1, { gain: -6 }); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.2, sc.T.end + 0.4), cut = E(t, sc.T.at + 0.1, sc.T.at + 1.0);
    return { cam: cam(lerp3(orb(22, 0.5, 6.5, [0, 3.6, 0]), orb(18, 0.35, 5.6, [0, 3.4, 0]), k), [0, 3.6, 0], 34, 0.03), ...AT(t, { cut }) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, T('money') - 0.1, 'HEAVY STEEL SAFE', W / 2, 290, 104, { col: GOLD, barCol: GOLD, stagger: 0.025 });
    kinetic(ctx, t, T('money') - 0.05, sc.T.end + 0.1, 'FULL OF CASH', W / 2, 290, 120, { col: GOLD, barCol: GOLD, stagger: 0.03 });
    pin3(ctx, t, T('steel') - 0.1, sc.T.end + 0.2, [2.55, 6.0, 0.9], 'thick walls', { dx: 150, dy: -120, size: 36 });
    pin3(ctx, t, T('money') - 0.1, sc.T.end + 0.2, [-0.5, 3.5, 0.9], 'cash cassettes', { dx: -160, dy: 470, below: true, size: 36, col: GOLD });
  },
};
RLKIT.scenes.pc = {
  sfx(sc, S) { S('whoosh', sc.T.at); S('beep', T('ordinary') - 0.1); S('stamp', T('ordinary computer') + 0.05); S('click', T('weaker') - 0.1); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.2, sc.T.end + 0.4), xr = E(t, sc.T.at + 0.2, sc.T.at + 1.1);
    const tg = [0, 10.2, 0];
    return { cam: cam(lerp3(orb(19, -0.45, 12.5, tg), orb(16, -0.3, 11.6, tg), k), tg, 34, 0.03), ...AT(t, { xray: xr, door: 1.95 * xr }) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, T('weaker') - 0.15, 'JUST A COMPUTER', W / 2, 290, 104, { col: AC, barCol: AC, stagger: 0.025 });
    kinetic(ctx, t, T('weaker') - 0.1, sc.T.end + 0.1, 'THIN CABINET', W / 2, 290, 120, { col: RED, barCol: RED, stagger: 0.03 });
    pin3(ctx, t, T('ordinary') - 0.1, sc.T.end + 0.2, [0.25, 10.5, -1.9], 'an ordinary PC', { dx: -120, dy: -330, size: 36, col: AC });
  },
};
RLKIT.scenes.obeys = {
  sfx(sc, S) { S('data', T('obeys') - 0.05); S('cash', T('whatever') - 0.1); S('beep', T('says') + 0.05, { gain: -4 }); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.2, sc.T.end + 0.4), tg = [0, 7.6, 0];
    const pulse = ((t - sc.T.at) * 0.9) % 1, pres = E(t, T('says') - 0.2, sc.T.end + 0.2);
    return { cam: cam(lerp3(orb(23, 0.75, 9.5, tg), orb(20, 0.62, 8.8, tg), k), tg, 34, 0.03), ...AT(t, { cut: 1, xray: 1, door: 1.95, pulse, present: pres }) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, sc.T.end + 0.1, 'IT JUST OBEYS', W / 2, 290, 116, { col: AC, barCol: AC, stagger: 0.028 });
    pin3(ctx, t, sc.T.at + 0.3, sc.T.end + 0.2, [1.1, 7.6, -2.1], 'commands', { dx: -250, dy: -300, size: 36, col: AC });
    pin3(ctx, t, T('dispenser') + 0.1, sc.T.end + 0.2, [0.0, 6.4, 1.6], 'cash dispenser', { dx: 120, dy: 380, below: true, size: 36, col: GOLD });
  },
};
let KEY0 = 0, OPEN0 = 0;
RLKIT.scenes.key = {
  prep(sc) { KEY0 = T('cheap') - 0.3; OPEN0 = T('generic') + 0.4; },
  sfx(sc, S) { S('click', KEY0 + 0.45); S('clunk', OPEN0 + 0.05, { gain: -4 }); S('stamp', T('generic key') + 0.05); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.2, sc.T.end + 0.4), key = E(t, KEY0, KEY0 + 0.5), door = 1.5 * E(t, OPEN0, OPEN0 + 0.9);
    const tg = lerp3([2.1, 12.4, 2.6], [0.4, 10.8, 1.0], E(t, OPEN0 - 0.2, OPEN0 + 0.9));
    return { cam: cam(lerp3([5.2, 13.3, 8.6], [9.5, 13.6, 14.0], E(t, OPEN0 - 0.3, OPEN0 + 1.0)), tg, 34, 0.04), ...AT(t, { key, door }) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, T('cheap') - 0.15, 'OPEN THE TOP', W / 2, 290, 116, { stagger: 0.03 });
    kinetic(ctx, t, T('cheap') - 0.1, sc.T.end + 0.1, 'GENERIC KEY', W / 2, 290, 126, { col: RED, barCol: RED, stagger: 0.03 });
    chip(ctx, t, T('often') - 0.1, sc.T.end + 0.1, 'OFTEN', W / 2, 420, { size: 36, col: '#ffffff' });
  },
};
let JACK1 = 0;
RLKIT.scenes.jackpot = {
  prep(sc) { JACK1 = T('pays') - 0.2; },
  sfx(sc, S) { S('data', sc.T.at + 0.1); S('beep', T('bad') - 0.05); S('cash', JACK1); S('flutter', JACK1 + 0.4); S('stamp', T('jackpotting') + 0.05); S('flutter', T('jackpotting') + 0.3, { gain: -4 }); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.2, sc.T.end + 0.4);
    return { cam: cam(lerp3(orb(26, -0.3, 5.5, MID), orb(30, -0.45, 6.2, [0, 6.6, 1.2]), k), lerp3([0, 8.4, 0], [0, 6.6, 1.2], k), 34, 0.04), ...AT(t, { hack: t > T('bad') - 0.2 ? 1 : 0, jack: JACK1, rate: 12 }) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, T('jackpotting') - 0.15, 'BAD SOFTWARE', W / 2, 290, 116, { col: RED, barCol: RED, stagger: 0.028 });
    kinetic(ctx, t, T('jackpotting') - 0.1, sc.T.end + 0.1, 'JACKPOTTING', W / 2, 290, 130, { col: AC, barCol: AC, stagger: 0.03 });
    chip(ctx, t, T('slot machine') - 0.1, T('jackpotting') - 0.15, 'LIKE A SLOT MACHINE', W / 2, 420, { size: 36, col: GOLD });
  },
};
RLKIT.scenes.fbi = {
  sfx(sc, S) { S('riser', T('seven') - 0.5); S('stamp', T('hundred') + 0.05); S('blip', T('one year') - 0.05); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.2, sc.T.end + 0.4), tg = [0, 3.5, 4.0];
    return { cam: cam(lerp3([-9, 10.5, 22], [-5, 8.5, 20], k), tg, 34, 0.04), ...AT(t, { hack: 1, jack: JACK1, rate: 12 }) }; },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.05, sc.T.end + 0.1, 'FBI COUNT · 2025', W / 2, 280, 56, { ls: '5px' });
    counter(ctx, t, T('seven') - 0.3, sc.T.end + 0.1, 0, 700, W / 2, 420, 170, (v) => (v >= 699.5 ? '700+' : Math.round(v).toString()), { dur: 0.9, col: AC, label: 'attacks in one year' });
  },
};
RLKIT.scenes.end = {
  sfx(sc, S) { S('click', T('better') - 0.1); S('beep', T('locks') + 0.05); S('riser', T('computer was') - 0.6); S('stamp', T('computer was') + 0.1); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.2, DURATION), lock = E(t, T('better') - 0.2, T('locks') + 0.3);
    return { cam: cam(lerp3(orb(26, 0.3, 5.0, MID), orb(30, 0.42, 6.0, MID), k), lerp3([0, 6.4, 1.0], MID, k), 34, 0.05), ...AT(t, { lock, hack: t > T('weak spot') ? 1 : 0 }) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, T('The safe') - 0.15, 'BETTER LOCKS', W / 2, 290, 120, { stagger: 0.03 });
    kinetic(ctx, t, T('The safe') - 0.1, T('computer was') - 0.2, 'NOT THE SAFE…', W / 2, 290, 120, { col: GOLD, barCol: GOLD, stagger: 0.03 });
    kinetic(ctx, t, T('computer was') - 0.15, DURATION + 1, 'THE COMPUTER', W / 2, 290, 124, { col: AC, barCol: AC, stagger: 0.03 });
  },
};
