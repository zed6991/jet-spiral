// Real kit: "Why Japan's Skyscrapers Sway But Don't Fall" (shorts/quake-sway). Studio diorama on a concrete slab that
// shakes: glass curtain-wall towers (window grid, random lit offices), a low shop whose storefront shatters (refractive
// shards), layered rubber/steel base isolators that shear, a cutaway tower with a hanging gold tuned-mass damper, a
// lattice "sky tree" with a concrete centre pillar, and a five-storey wooden pagoda around its own centre pillar.
'use strict';
RLKIT.accent = '#ffc35a';
RLKIT.spp = 12;
RLKIT.expo = 1.0;
RLKIT.look = { bloom: 0.4, vig: 0.34, grain: 0.017, sat: 1.04 };

RLKIT.glsl = `
#define MAXT 60.0
#define STEPS 200
// uP: 0 time, 1 ground x offset, 2 isolation (pads on), 3 base x offset (building above pads), 4 cutaway (damper bay open),
//     5 pillar glow, 6 slab size, 7 shop on, 8 damper ball x offset (relative to tower)
// uV[0..3] structures (x, z, height, sway at top)   uV[4..7] (kind 0 glass tower 1 lattice tree 2 pagoda, half width, -, -)
// uV[9..14] glass shards (x, y, z, size)
const int NLIGHT = 3;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  dist = 40.0;
  if (i == 0){ L = normalize(vec3(-0.55, 0.9, 0.45)); col = vec3(3.0, 2.75, 2.45); soft = 9.0; }
  else if (i == 1){ L = normalize(vec3(0.8, 0.35, -0.6)); col = vec3(0.8, 1.05, 1.5); soft = 6.0; }
  else { L = normalize(vec3(0.4, 0.22, 0.9)); col = vec3(0.85, 0.75, 0.65); soft = 6.0; }
}
vec3 ambient(vec3 n){ return vec3(0.03, 0.034, 0.042)*(0.6 + 0.4*n.y); }
vec3 env(vec3 d){
  vec3 col = mix(vec3(0.006, 0.007, 0.01), vec3(0.03, 0.034, 0.045), smoothstep(-0.1, 0.7, d.y));
  for (int i = 0; i < 14; i++){
    float fi = float(i);
    vec3 bd = normalize(vec3((h1(fi*3.0)*2.0 - 1.0)*1.5, h1(fi*3.0 + 1.0)*0.25 + 0.0, -1.0));
    vec3 bc = mix(vec3(1.0, 0.6, 0.25), vec3(0.4, 0.65, 1.0), step(0.6, h1(fi + 7.0)));
    col += bc*smoothstep(0.9978, 0.9988, dot(d, bd))*(0.25 + 0.5*h1(fi + 30.0));
  }
  if (BOUNCE == 1 || THRU > 0){
    col += vec3(4.5, 4.2, 3.9)*smoothstep(0.7, 0.78, dot(d, normalize(vec3(-0.55, 0.9, 0.45))));
    col += vec3(0.9, 1.2, 1.6)*smoothstep(0.08, 0.04, abs(d.x - 0.9))*smoothstep(0.7, 0.0, abs(d.y - 0.2));
  }
  return col;
}
float sdCapY(vec3 p, float h, float r){ p.y -= clamp(p.y, 0.0, h); return length(p) - r; }
float sdSeg(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba)/dot(ba, ba), 0.0, 1.0); return length(pa - ba*h) - r; }
// shear sway: x offset grows with height^2
float swayAt(float y, float H, float s){ float k = clamp(y/H, 0.0, 1.2); return s*k*k; }
float baseY(){ return uP[2] > 0.5 ? 0.22 : 0.0; }
vec2 glassTower(vec3 q, float H, float hw, float sway){
  q.x -= swayAt(q.y, H, sway);
  float d = sdBox(q - vec3(0.0, H*0.5, 0.0), vec3(hw, H*0.5, hw)) - 0.01;
  float crown = sdBox(q - vec3(0.0, H + 0.08, 0.0), vec3(hw*0.7, 0.08, hw*0.7));
  d = min(d, crown);
  vec2 r = vec2(d, 3.0);
  if (uP[4] > 0.0){   // open the front of the top floors to show the damper
    float cut = sdBox(q - vec3(0.0, H*0.82, hw*0.6), vec3(hw*0.85, H*0.09, hw*0.75));
    r.x = max(r.x, -cut);
    // floor slabs + core walls inside the cut
    float sl = sdBox(q - vec3(0.0, H*0.73, 0.0), vec3(hw*0.98, 0.012, hw*0.98));
    r = opU(r, vec2(sl, 4.0));
    // damper: cables + gold ball
    vec3 bc = vec3(uP[8], H*0.8, 0.0);
    float ball = length(q - bc) - hw*0.42;
    float cab = min(sdSeg(q, vec3(-hw*0.5, H*0.91, 0.0), bc, 0.006), sdSeg(q, vec3(hw*0.5, H*0.91, 0.0), bc, 0.006));
    r = opU(r, vec2(ball, 6.0)); r = opU(r, vec2(cab, 14.0));
  }
  return r;
}
vec2 latticeTree(vec3 q, float H, float hw, float sway){
  float sx = swayAt(q.y, H, sway);
  vec3 qf = q; qf.x -= sx;
  float k = clamp(qf.y/H, 0.0, 1.0);
  float R = mix(hw, hw*0.32, pow(k, 0.7));
  float rr = length(qf.xz), ang = atan(qf.z, qf.x);
  float shell = abs(rr - R) - 0.018;
  // diagonal lattice on the shell (two helix families + rings)
  float u = ang*R, v = qf.y; float cell = 0.16;
  float l1 = abs(fract((u + v)/cell) - 0.5)*cell, l2 = abs(fract((u - v)/cell) - 0.5)*cell, l3 = abs(fract(v/(cell*1.4)) - 0.5)*cell*1.4;
  float lat = min(min(l1, l2), l3) - 0.012;
  float frame = max(shell, lat*0.7);
  frame = max(frame, qf.y - H*0.9); frame = max(frame, -qf.y);
  vec2 r = vec2(frame, 7.0);
  // decks
  float d1 = sdCyl(qf - vec3(0.0, H*0.55, 0.0), mix(hw, hw*0.32, pow(0.55, 0.7)) + 0.08, 0.05);
  float d2 = sdCyl(qf - vec3(0.0, H*0.75, 0.0), mix(hw, hw*0.32, pow(0.75, 0.7)) + 0.06, 0.035);
  r = opU(r, vec2(min(d1, d2), 13.0));
  float mast = sdCyl(qf - vec3(0.0, H*0.95, 0.0), 0.035, H*0.1);
  r = opU(r, vec2(mast, 7.0));
  // centre pillar sways less / later (it is only loosely tied to the frame)
  vec3 qc = q; qc.x -= swayAt(q.y, H, sway*0.45);
  float pil = sdCyl(qc - vec3(0.0, H*0.4, 0.0), 0.075, H*0.4);
  r = opU(r, vec2(pil, 8.0));
  return r;
}
vec2 pagoda(vec3 q, float H, float hw, float sway){
  vec2 r = vec2(1e5, 9.0);
  float th = H/5.6;
  for (int i = 0; i < 5; i++){
    float fi = float(i);
    float off = sway*(mod(fi, 2.0) < 0.5 ? 1.0 : -0.55)*(0.3 + 0.2*fi);   // "snake dance": tiers move against each other
    vec3 t = q - vec3(off, th*fi, 0.0);
    float bw = hw*(0.62 - 0.06*fi);
    float body = sdBox(t - vec3(0.0, th*0.38, 0.0), vec3(bw, th*0.38, bw));
    float rw = hw*(1.05 - 0.08*fi);
    vec3 rq = t - vec3(0.0, th*0.86, 0.0);
    float m = max(abs(rq.x), abs(rq.z))/rw;
    rq.y += 0.16*th*m - 0.22*th*smoothstep(0.75, 1.0, m)*smoothstep(0.6, 1.0, min(abs(rq.x), abs(rq.z))/rw);
    float roof = sdBox(rq, vec3(rw, th*0.07, rw))*0.6;
    if (uP[4] > 0.0) body = max(body, -sdBox(t - vec3(bw*0.5, th*0.4, bw*0.5), vec3(bw*0.55, th*0.5, bw*0.55)));
    r = opU(r, vec2(body, 9.0)); r = opU(r, vec2(roof, 10.0));
  }
  float sorin = sdCyl(q - vec3(sway*0.4, th*5.0 + th*0.5, 0.0), 0.018, th*0.6);
  for (int j = 0; j < 4; j++) sorin = min(sorin, sdCyl(q - vec3(sway*0.4, th*5.0 + th*(0.15 + 0.22*float(j)), 0.0), 0.06 - 0.008*float(j), 0.008));
  r = opU(r, vec2(sorin, 11.0));
  float pil = sdCyl(q - vec3(sway*0.2, th*2.7, 0.0), 0.05, th*2.7);
  r = opU(r, vec2(pil, 8.0));
  return r;
}
vec2 map(vec3 p){
  vec2 r = vec2(p.y + 0.25, 1.0);                 // studio floor
  float gx = uP[1], S = uP[6];
  vec3 ps = p - vec3(gx, -0.125, 0.0);
  float slab = sdBox(ps, vec3(S, 0.125, S*0.7)) - 0.01;
  float by = baseY();
  // pit for the isolators under structure 0
  if (uP[2] > 0.5){ vec3 pp = p - vec3(uV[0].x + gx, 0.0, uV[0].y); slab = max(slab, -sdBox(pp, vec3(uV[4].y + 0.18, 0.2, uV[4].y + 0.18))); slab = max(slab, -sdBox(pp - vec3(0.0, -0.05, 2.0), vec3(uV[4].y + 0.18, 0.25, 2.0))); }
  r = opU(r, vec2(slab, 2.0));
  for (int i = 0; i < 4; i++){
    if (uV[i].z <= 0.0) continue;
    float kind = uV[4 + i].x, hw = uV[4 + i].y, H = uV[i].z;
    vec3 q = p - vec3(uV[i].x + gx, 0.0, uV[i].y);
    if (i == 0 && uP[2] > 0.5){
      // base isolators: layered rubber cylinders shearing between the pit floor (moves with ground) and the base plate
      float shear = uP[3];
      vec3 pq = q - vec3(0.0, -0.2, 0.0);
      float pads = 1e5;
      for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++){
        vec3 c = pq - vec3(float(a)*hw*0.7, 0.0, float(b)*hw*0.7);
        float f = clamp(c.y/0.2, 0.0, 1.0); c.x -= shear*f;
        pads = min(pads, sdCyl(c - vec3(0.0, 0.1, 0.0), 0.075, 0.1) - 0.004);
      }
      r = opU(r, vec2(pads, 5.0));
      q.x -= shear;
      float plate = sdBox(q - vec3(0.0, 0.01, 0.0), vec3(hw + 0.08, 0.03, hw + 0.08));
      r = opU(r, vec2(plate, 4.0));
      q.y -= 0.04;
    }
    if (length(q.xz) > hw*2.2 + abs(uV[i].w) + 0.3){ r.x = min(r.x, length(q.xz) - hw*2.2 - abs(uV[i].w)); continue; }
    if (kind < 0.5) r = opU(r, glassTower(q, H, hw, uV[i].w));
    else if (kind < 1.5) r = opU(r, latticeTree(q, H, hw, uV[i].w));
    else r = opU(r, pagoda(q, H, hw, uV[i].w));
  }
  if (uP[7] > 0.0){   // low shop with a storefront
    vec3 q = p - vec3(gx + 0.0, 0.0, 0.9);
    float shop = sdBox(q - vec3(0.0, 0.2, 0.0), vec3(0.75, 0.2, 0.22));
    shop = max(shop, -sdBox(q - vec3(0.0, 0.17, 0.22), vec3(0.6, 0.12, 0.05)));
    r = opU(r, vec2(shop, 13.0));
    float lit = sdBox(q - vec3(0.0, 0.17, 0.14), vec3(0.58, 0.11, 0.01));
    r = opU(r, vec2(lit, 15.0));
  }
  if (!SHADOWING) for (int i = 9; i < 15; i++){
    vec4 s = uV[i]; if (s.w <= 0.0) continue;
    vec3 q = p - s.xyz; float a = float(i)*1.7 + uP[0]*(3.0 + float(i));
    q.xy = rot(a)*q.xy; q.yz = rot(a*0.7)*q.yz;
    r = opU(r, vec2(sdBox(q, vec3(s.w, s.w*0.7, 0.004)), 12.0));
  }
  return r;
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (id < 1.5){ m.alb = vec3(0.025, 0.026, 0.03)*(0.8 + 0.4*fbm3(p*2.0, 3)); m.rough = 0.35; m.spec = 0.6; }
  else if (id < 2.5){   // concrete slab with road markings feel
    float g = fbm3(p*7.0, 4);
    m.alb = vec3(0.3, 0.3, 0.31)*(0.75 + 0.4*g); m.rough = 0.8; m.spec = 0.4;
    if (n.y > 0.5){ vec3 q = p - vec3(uP[1], 0.0, 0.0); float lane = smoothstep(0.012, 0.006, abs(q.z - 0.55))*step(0.5, fract(q.x*3.0)); m.alb = mix(m.alb, vec3(0.75, 0.72, 0.6), lane*0.7); }
  } else if (id < 3.5){  // curtain wall: mullions, spandrels, dark glass, some warm lit offices
    vec3 a = abs(n); vec2 uv = a.x > a.z ? p.zy : p.xy; if (a.y > 0.9) uv = p.xz;
    vec2 g = vec2(uv.x*26.0, uv.y*30.0); vec2 f = fract(g); vec2 c = floor(g);
    float mull = max(smoothstep(0.1, 0.03, min(f.x, 1.0 - f.x)), smoothstep(0.16, 0.06, min(f.y, 1.0 - f.y)));
    m.alb = vec3(0.02, 0.025, 0.03); m.rough = 0.06; m.spec = 1.0;
    float on = step(0.9, h2(ivec2(c) + ivec2(int(a.x*7.0), 0)))*step(0.35, h2(ivec2(int(c.y)/3, int(c.x)/4) + 31));
    m.emit = vec3(1.0, 0.74, 0.46)*on*0.3*(1.0 - mull)*(0.6 + 0.4*h2(ivec2(c) + 99));
    m.alb = mix(m.alb, vec3(0.16, 0.17, 0.19), mull); m.rough = mix(m.rough, 0.35, mull);
  } else if (id < 4.5){ m.alb = vec3(0.42, 0.41, 0.4)*(0.8 + 0.3*fbm3(p*12.0, 3)); m.rough = 0.75; m.spec = 0.4; }
  else if (id < 5.5){   // rubber + steel shims
    float band = smoothstep(0.35, 0.5, abs(fract(p.y*55.0) - 0.5)*2.0);
    m.alb = mix(vec3(0.03, 0.03, 0.032), vec3(0.5, 0.52, 0.55), band); m.metal = band*0.6; m.rough = mix(0.6, 0.3, band);
  } else if (id < 6.5){ m.alb = vec3(1.0, 0.76, 0.36); m.metal = 0.3; m.rough = 0.22; m.spec = 1.0; }
  else if (id < 7.5){ m.alb = vec3(0.82, 0.84, 0.88); m.rough = 0.35; m.spec = 0.8; }
  else if (id < 8.5){
    m.alb = vec3(0.5, 0.49, 0.47)*(0.8 + 0.3*fbm3(p*15.0, 3)); m.rough = 0.8;
    m.emit = vec3(1.0, 0.65, 0.25)*uP[5]*(0.6 + 0.4*sin(uP[0]*4.0));
  } else if (id < 9.5){   // weathered vermilion / dark wood
    float g = fbm3(vec3(p.x*3.0, p.y*40.0, p.z*3.0), 3);
    m.alb = mix(vec3(0.32, 0.07, 0.04), vec3(0.45, 0.12, 0.06), g); m.rough = 0.6; m.spec = 0.5;
  } else if (id < 10.5){ m.alb = vec3(0.07, 0.075, 0.08)*(0.8 + 0.4*smoothstep(0.3, 0.7, fract(p.x*30.0 + p.z*30.0))); m.rough = 0.45; }
  else if (id < 11.5){ m.alb = vec3(0.6, 0.42, 0.2); m.metal = 0.25; m.rough = 0.3; }
  else if (id < 12.5){ m.ior = 1.5; m.alb = vec3(1.0); m.absorb = vec3(0.4, 0.15, 0.25); }
  else if (id < 13.5){ m.alb = vec3(0.55, 0.53, 0.5)*(0.85 + 0.3*fbm3(p*10.0, 3)); m.rough = 0.7; }
  else if (id < 14.5){ m.alb = vec3(0.6); m.metal = 0.25; m.rough = 0.3; }
  else { m.alb = vec3(0.1); m.emit = vec3(2.2, 1.5, 0.9)*(0.7 + 0.3*fbm3(p*8.0, 2)); }
  return m;
}
`;

// ---------------------------------------------------------------- JS
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
function cam(pos, tgt, fov = 34, aper = 0.02) { return { pos, tgt, fov, aper, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
// earthquake ground motion: sum of fast sines inside an envelope
function quake(t, t0, dur, amp) {
  const k = clamp((t - t0) / 0.25) * (1 - clamp((t - t0 - dur) / 1.2)); if (k <= 0) return 0;
  return amp * k * (Math.sin(t * 31) * 0.5 + Math.sin(t * 19.3 + 1) * 0.35 + Math.sin(t * 43.1 + 2) * 0.15);
}
// slow building response (what the tower does above isolators or as a whole): gentle, low frequency
function slow(t, t0, dur, amp, f = 3.1, damp = 0) {
  const k = clamp((t - t0) / 0.8); if (k <= 0) return 0;
  const decay = Math.exp(-damp * Math.max(0, t - t0 - dur * 0.3));
  return amp * k * decay * Math.sin((t - t0) * f);
}
const S = (o = {}) => ({ x: 0, z: 0, h: 3, sway: 0, kind: 0, hw: 0.32, ...o });
function V(list, shards = []) {
  const v = [];
  for (let i = 0; i < 4; i++) { const s = list[i]; v[i] = s ? [s.x, s.z, s.h, s.sway] : [0, 0, 0, 0]; v[4 + i] = s ? [s.kind, s.hw, 0, 0] : [0, 0, 0, 0]; }
  v[8] = [0, 0, 0, 0];
  for (let i = 0; i < 6; i++) { const s = shards[i]; v[9 + i] = s ? [s.x, s.y, s.z, s.s] : [0, 0, 0, 0]; }
  return v;
}
const P = (t, o = {}) => [t, o.gx ?? 0, o.iso ? 1 : 0, o.bx ?? 0, o.cut ?? 0, o.glow ?? 0, o.slab ?? 2.2, o.shop ? 1 : 0, o.ball ?? 0];
function shards(t, t0) {
  if (t < t0) return [];
  const dt = t - t0, out = [];
  for (let i = 0; i < 6; i++) {
    const vx = (i - 2.5) * 0.35, vz = 0.8 + 0.25 * ((i * 7) % 3), vy = 0.9 + 0.2 * (i % 2);
    const y = 0.17 + vy * dt - 2.5 * dt * dt; if (y < 0.012) { out.push({ x: vx * 0.55, y: 0.012, z: 1.12 + vz * 0.55, s: 0.035 }); continue; }
    out.push({ x: (i - 2.5) * 0.18 + vx * dt, y, z: 1.13 + vz * dt, s: 0.03 + 0.012 * (i % 3) });
  }
  return out;
}
function dateCard(ctx, t, t0, t1) {
  const a = fade(t, t0, t1); if (a <= 0) return;
  card(ctx, W / 2, 170, 720, 92, a, { r: 46 });
  ctx.save(); ctx.globalAlpha = a; font(ctx, 36, 700); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ff5d5d'; ctx.beginPath(); ctx.arc(W / 2 - 300, 170, 9 + 2 * Math.sin(t * 8), 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.letterSpacing = '2px'; ctx.fillText('8 NOV 2026 · M5.7 · CENTRAL JAPAN', W / 2 + 14, 172); ctx.restore();
}
// two traces: ground (fast, big) vs building (slow, gentle)
function traces(ctx, t, t0, t1, gfn, bfn) {
  const a = fade(t, t0, t1); if (a <= 0) return;
  const x0 = 120, x1 = W - 120, N = 120, span = 2.2;
  [[gfn, 1290, '#ff6b5d', 'GROUND'], [bfn, 1450, RLKIT.accent, 'BUILDING']].forEach(([fn, y, col, lab]) => {
    const pts = []; for (let i = 0; i <= N; i++) { const tt = t - span + (span * i) / N; pts.push([lerp(x0, x1, i / N), y - fn(tt) * 260]); }
    glowLine(ctx, pts, 1, 4, col, { alpha: a });
    ctx.save(); ctx.globalAlpha = a; font(ctx, 30, 700); ctx.fillStyle = col; ctx.letterSpacing = '3px'; ctx.textAlign = 'left'; ctx.fillText(lab, x0, y - 70); ctx.restore();
  });
}

RLKIT.under = (ctx) => {   // scrim behind the titles at the top
  const g = ctx.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, 'rgba(0,0,0,0.6)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 560);
  const g2 = ctx.createLinearGradient(0, H * 0.7, 0, H); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = g2; ctx.fillRect(0, H * 0.7, W, H * 0.3);
};
// ---------------------------------------------------------------- scenes
RLKIT.scenes.hook = {
  sfx(sc, S2) { S2('rumble', 0.0); S2('glass', T('shattered') - 0.15); S2('stamp', T('stayed standing')); },
  gl(sc, t, lt) {
    const gx = quake(t, 0.0, 4.2, 0.035), k = ease.out(clamp(lt / 5));
    return { cam: cam([1.4 - 0.7 * k, 2.2 + 0.3 * k, 11.2 - 0.6 * k], [0, 1.75, 0], 34, 0.02), P: P(t, { gx, shop: 1 }),
      V: V([S({ x: -0.7, z: -0.35, h: 3.2, sway: slow(t, 0.2, 4, 0.08, 4.0) }), S({ x: 0.65, z: -0.6, h: 2.5, hw: 0.28, sway: slow(t, 0.3, 4, 0.06, 4.6) }), S({ x: 0.15, z: -1.2, h: 3.8, hw: 0.3, sway: slow(t, 0.25, 4, 0.1, 3.4) })],
        shards(t, T('shattered') - 0.1).map((s) => ({ ...s, x: s.x + gx }))) };
  },
  ui(ctx, sc, t) {
    dateCard(ctx, t, 0.15, sc.T.end + 0.3);
    title(ctx, t, T('shattered') - 0.1, sc.T.end + 0.3, 'windows shattered', W / 2, 1230, 54, { col: '#ff8a7a' });
    title(ctx, t, T('stayed standing') - 0.1, sc.T.end + 0.3, 'TOWERS STOOD', W / 2, 330, 90, { ls: '5px', col: RLKIT.accent });
  },
  review: (sc) => [0.8, T('shattered') + 0.3, sc.T.end - 0.2],
};
RLKIT.scenes.how = {
  sfx(sc, S2) { S2('rumble', sc.T.at); S2('creak', sc.T.at + 0.8); },
  gl(sc, t, lt) {
    const gx = quake(t, sc.T.at, 3, 0.04);
    return { cam: cam([1.2, 1.2 + 0.4 * lt / 3, 9.6], [0, 1.75, 0], 34, 0.02), P: P(t, { gx, slab: 1.6 }),
      V: V([S({ h: 3.4, sway: slow(t, sc.T.at, 3, 0.22, 3.2) })]) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, T("don't fight") - 0.1, sc.T.end + 0.3, "THEY DON'T", W / 2, 270, 86, { ls: '5px' });
    title(ctx, t, T("don't fight") + 0.1, sc.T.end + 0.3, 'fight the shaking', W / 2, 375, 60, { col: RLKIT.accent });
  },
};
RLKIT.scenes.pads = {
  sfx(sc, S2) { S2('thunk', T('rubber pads')); },
  gl(sc, t, lt) {
    const k = ease.inOut(clamp(lt / 4));
    const gx = quake(t, sc.T.at + 0.6, 3, 0.03), bx = slow(t, sc.T.at + 0.6, 3, 0.02, 2.5);
    return { cam: cam([0.9 - 0.4 * k, 0.25 + 0.1 * k, 3.4 - 0.3 * k], [0, 0.05, 0], 34, 0.01), P: P(t, { gx, iso: 1, bx: bx - gx, slab: 1.6 }),
      V: V([S({ h: 3.2, hw: 0.36 })]) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, T('rubber pads') - 0.1, sc.T.end + 0.3, 'GIANT RUBBER PADS', W / 2, 270, 78, { ls: '4px', col: RLKIT.accent, maxW: 980 });
    title(ctx, t, T('springs') - 0.1, sc.T.end + 0.3, 'like springs under a car', W / 2, 375, 54);
  },
};
RLKIT.scenes.glide = {
  sfx(sc, S2) { S2('rumble', sc.T.at); S2('whoosh', T('glides')); },
  gl(sc, t, lt) {
    const gx = quake(t, sc.T.at, 6, 0.06), bx = slow(t, sc.T.at, 6, 0.02, 2.2);
    return { cam: cam([1.1, 0.7, 6.4], [0, 0.95, 0], 34, 0.012), P: P(t, { gx, iso: 1, bx: bx - gx, slab: 1.6 }),
      V: V([S({ h: 3.2, hw: 0.36 })]) };
  },
  ui(ctx, sc, t) {
    traces(ctx, t, sc.T.at + 0.2, sc.T.end + 0.3, (tt) => quake(tt, sc.T.at, 6, 0.06) / 0.06 * 0.35, (tt) => slow(tt, sc.T.at, 6, 0.02, 2.2) / 0.02 * 0.12);
    title(ctx, t, T('jolts') - 0.1, sc.T.end + 0.3, 'ground: jolts', W / 2, 270, 64, { col: '#ff8a7a' });
    title(ctx, t, T('glides') - 0.1, sc.T.end + 0.3, 'building: glides', W / 2, 360, 64, { col: RLKIT.accent });
  },
};
RLKIT.scenes.damper = {
  sfx(sc, S2) { S2('creak', sc.T.at + 0.2); S2('ding', T('shock absorbers')); },
  gl(sc, t, lt) {
    const sway = slow(t, sc.T.at, 6, 0.14, 2.6, 0.9), ball = -sway * 1.6;
    return { cam: cam([0.6, 2.8, 3.4], [0, 2.75, 0], 36, 0.012), P: P(t, { cut: 1, ball, slab: 1.6 }),
      V: V([S({ h: 3.4, hw: 0.38, sway })]) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.15, sc.T.end + 0.3, 'DAMPERS', W / 2, 270, 96, { ls: '6px', col: RLKIT.accent });
    title(ctx, t, T('soaking') - 0.1, sc.T.end + 0.3, 'soak up the sway', W / 2, 380, 58);
    const sway = slow(t, sc.T.at, 6, 0.14, 2.6, 0.9), p = project([-sway * 1.6 + sway * 0.66, 2.72, 0.2]);
    callout(ctx, t, T('shock absorbers') - 0.1, sc.T.end + 0.3, 'swings the other way', p[0], 1350, p[0], p[1] + 60, { below: true, maxW: 700 });
  },
};
RLKIT.scenes.skytree = {
  sfx(sc, S2) { S2('whoosh', sc.T.at); S2('riser', T('fourteen hundred') - 0.5); },
  gl(sc, t, lt) {
    const k = ease.out(clamp(lt / 4));
    return { cam: cam([1.4 - 0.6 * k, 0.6 + 1.2 * k, 9.0 - 0.6 * k], [0, 2.4, 0], 36, 0.015), P: P(t, { slab: 1.6 }),
      V: V([S({ kind: 1, h: 4.8, hw: 0.5, sway: 0.05 * Math.sin(t * 1.8) })]) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.15, sc.T.end + 0.3, 'TOKYO SKYTREE', W / 2, 270, 86, { ls: '5px' });
    title(ctx, t, T('fourteen hundred') - 0.1, sc.T.end + 0.3, 'a 1,400-year-old idea', W / 2, 375, 58, { col: RLKIT.accent });
  },
};
RLKIT.scenes.pagoda = {
  sfx(sc, S2) { S2('stamp', T('pillar') - 0.05); S2('creak', T('pagodas')); },
  gl(sc, t, lt) {
    const tree = lt < 2.2, k = ease.inOut(clamp(lt / 2.2));
    if (tree) return { cam: cam([0.5, 1.6, 6.4 - 1.0 * k], [0, 2.0, 0], 36, 0.015), P: P(t, { slab: 1.6, glow: E(t, T('pillar') - 0.2, T('pillar') + 0.4), cut: 0 }),
      V: V([S({ kind: 1, h: 4.8, hw: 0.5, sway: 0.08 * Math.sin(t * 1.8) })]) };
    const k2 = ease.out(clamp((lt - 2.2) / 4));
    return { cam: cam([2.2 - 0.6 * k2, 1.5 + 0.2 * k2, 7.0 - 0.4 * k2], [0, 1.35, 0], 36, 0.015), P: P(t, { slab: 1.6, glow: 1, cut: 1 }),
      V: V([S({ kind: 2, h: 2.4, hw: 0.75, sway: 0.06 * Math.sin(t * 2.2) })]) };
  },
  ui(ctx, sc, t, lt) {
    title(ctx, t, T('pillar') - 0.1, sc.T.end + 0.3, 'A GIANT CENTRE PILLAR', W / 2, 270, 74, { ls: '3px', col: RLKIT.accent, maxW: 980 });
    title(ctx, t, T('pagodas') - 0.1, sc.T.end + 0.3, 'like old wooden pagodas', W / 2, 370, 56);
    if (lt > 2.2) { const p = project([0, 0.9, 0]); callout(ctx, t, sc.T.at + 2.4, sc.T.end + 0.3, 'shinbashira', W * 0.74, 1260, p[0], p[1], { below: true }); }
  },
  review: (sc) => [sc.T.at + 1.2, sc.T.at + 3.4, sc.T.end - 0.2],
};
RLKIT.scenes.outro = {
  sfx(sc, S2) { S2('stamp', T('how to sway') - 0.05); },
  gl(sc, t, lt) {
    const k = ease.out(clamp(lt / 5));
    return { cam: cam([0.3, 1.8 + 0.3 * k, 12.0 + 0.6 * k], [0, 2.1, 0], 34, 0.015), P: P(t, { slab: 2.6 }),
      V: V([S({ x: -1.0, z: 0.25, kind: 2, h: 2.0, hw: 0.62, sway: 0.05 * Math.sin(t * 2.2) }), S({ x: 0.05, z: -0.4, kind: 1, h: 4.6, hw: 0.48, sway: 0.08 * Math.sin(t * 1.6) }), S({ x: 1.0, z: 0.15, h: 3.0, hw: 0.32, sway: 0.1 * Math.sin(t * 2.0 + 1) })]) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.15, DURATION + 1, "NOT STIFF.", W / 2, 270, 96, { ls: '6px' });
    title(ctx, t, T('how to sway') - 0.15, DURATION + 1, 'FLEXIBLE.', W / 2, 385, 96, { ls: '6px', col: RLKIT.accent });
  },
};
