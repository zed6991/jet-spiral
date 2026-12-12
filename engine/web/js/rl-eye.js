// Real kit: "Why Do Eyes Glow Red in Flash Photos?" (shorts/red-eye).
//   uScene 0  close-up eye: wet sclera (SSS, veins) in a hollow shell, iris disc with radial fibres and a variable pupil,
//             a refractive cornea (real.js dielectric, IOR 1.376) giving true magnification and the catch-light, skin with
//             rounded lids and lashes. Behind the pupil the back of the eye glows red (or tapetum green, cat mode) when the
//             flash fires: the red eye is literally light coming back out of the pupil.
//   uScene 1  the same eye cut in half (side view): sclera / choroid / retina layers, lens, beam path drawn in 2D.
//   uScene 2  a fly-over of the retina: orange fundus, branching blood vessels, the optic disc.
'use strict';
RLKIT.accent = '#ff5a4a';
RLKIT.spp = 12;
RLKIT.expo = 1.0;
RLKIT.shutter = 0.5;
RLKIT.look = { bloom: 0.5, vig: 0.4, grain: 0.018, sat: 1.05 };

RLKIT.glsl = `
#define MAXT 40.0
#define STEPS 200
#define MAXB 7
// uP: 0 time, 1 room light, 2 pupil radius, 3 flash glow (red eye), 4 cat mode, 5 flash fill light, 6 cut-away beam glow
// uV[0]: gaze (yaw, pitch, -, -)
const int NLIGHT = 2;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  dist = 40.0; float k = uP[1];
  if (uScene == 2){ if (i == 0){ L = normalize(vec3(0.0, 1.0, 0.4)); col = vec3(2.2, 2.0, 1.8); soft = 12.0; } else { L = normalize(vec3(-0.5, 0.6, -0.6)); col = vec3(0.6, 0.4, 0.35); soft = 10.0; } return; }
  if (i == 0){ L = normalize(vec3(-0.5, 0.55, 0.7)); col = vec3(2.4, 2.3, 2.2)*k; soft = 9.0; }
  else { L = normalize(vec3(0.0, 0.05, 1.0)); col = vec3(5.0, 5.0, 5.2)*uP[5]; soft = 30.0; }   // the camera flash
}
vec3 ambient(vec3 n){ return vec3(0.03, 0.028, 0.03)*(0.6 + 0.4*n.y)*(uP[1] + 0.15) + vec3(0.1)*uP[5]; }
vec3 env(vec3 d){
  vec3 c = mix(vec3(0.006, 0.006, 0.008), vec3(0.03, 0.03, 0.036), smoothstep(-0.2, 0.7, d.y))*(0.3 + 0.7*uP[1]);
  if (BOUNCE == 1 || THRU > 0){
    vec3 q = d - normalize(vec3(-0.5, 0.55, 0.7));
    c += vec3(5.0, 4.9, 4.7)*uP[1]*smoothstep(0.2, 0.17, abs(q.x))*smoothstep(0.14, 0.11, abs(q.y));          // window catch-light
    c += vec3(30.0)*uP[5]*smoothstep(0.035, 0.02, length(d.xy - vec2(0.0, 0.05)))*step(0.0, d.z);         // flash catch-light
  }
  return c;
}
// ---------- eye (radius 1, looking down +z)
const float IZ = 0.62;                       // iris plane
float corneaBody(vec3 q){ return max(max(length(q - vec3(0.0, 0.0, 0.42)) - 0.64, IZ + 0.012 - q.z), length(q.xy) - 0.495); }
vec3 gazeLoc(vec3 p){ vec3 q = p; q.xz = rot(uV[0].x)*q.xz; q.yz = rot(uV[0].y)*q.yz; return q; }
float pupilD(vec2 xy){
  float r = uP[2];
  if (uP[4] > 0.5){ float w = mix(0.07, r, smoothstep(0.2, 0.5, r)); return length(xy/vec2(w, max(r, 0.3)*1.35)) - 1.0; }   // cat: slit that rounds out
  return length(xy) - r;
}
vec2 eye(vec3 p, bool cut){
  vec3 q = gazeLoc(p);
  float sc = abs(length(q) - 0.96) - 0.04;                       // sclera shell
  float hole = length(q.xy) - 0.5;                                // opening for the cornea / iris
  sc = max(sc, -max(hole, IZ - 0.05 - q.z));
  if (cut) sc = max(sc, q.x);
  vec2 r = vec2(SHADOWING && !cut ? 1e5 : sc, 20.0);         // the eyeball does not shadow its own iris (the cornea would lens that light in)
  float iris = max(max(abs(q.z - IZ) - 0.008, length(q.xy) - 0.75), -pupilD(q.xy));   // runs under the sclera: seals the eye
  if (cut) iris = max(iris, q.x);
  if (iris < r.x) r = vec2(iris, 21.0);
  if (!SHADOWING){ float co = corneaBody(q); if (cut) co = max(co, q.x); if (co < r.x) r = vec2(co, 22.0); }
  if (cut){ float lens = max(length((q - vec3(0.0, 0.0, 0.45))/vec3(0.36, 0.36, 0.17)) - 1.0, q.x)*0.17; if (lens < r.x) r = vec2(lens, 23.0); }
  return r;
}
// skin around the eye: a gently curved face surface with an almond opening, rounded lids and lashes
float smax(float a, float b, float k){ return -smin(-a, -b, k); }
float almond(vec2 xy){ vec2 a = vec2(1.02, uP[4] > 0.5 ? 0.68 : 0.5); float up = length(xy/vec2(a.x, a.y*1.15)) - 1.0, dn = length(xy/vec2(a.x, a.y*0.85)) - 1.0; return (xy.y > 0.0 ? up : dn)*0.5; }
float lashes(vec3 p){
  if (uP[4] > 0.5 || p.y < 0.2) return 1e5;
  float a = 1.02, b = 0.5*1.15, best = 1e5;
  float th = atan(p.y/b, p.x/a);
  const float N = 46.0; float cell = PI/N;
  for (int k = -1; k <= 1; k++){
    float tc = (floor(th/cell) + 0.5 + float(k))*cell;
    if (tc < 0.18 || tc > PI - 0.18) continue;
    float jit = h1(floor(tc/cell)*7.0) - 0.5;
    vec3 base = vec3(a*cos(tc), b*sin(tc), 0.9 + 0.02*sin(tc));
    vec3 dir = normalize(vec3(cos(tc)*0.5, 0.6 + 0.3*sin(tc), 0.75));
    float L = (0.2 + 0.08*sin(tc))*(0.85 + 0.3*jit);
    vec3 pa = p - base; float h = clamp(dot(pa, dir)/L, 0.0, 1.0);
    vec3 c = base + dir*L*h + vec3(0.0, 0.06, -0.02)*h*h;          // curl
    best = min(best, length(p - c) - mix(0.009, 0.002, h));
  }
  return best;
}
vec2 face(vec3 p){
  float z0 = 0.86 - 0.08*p.x*p.x - 0.06*p.y*p.y + 0.18*smoothstep(0.4, 1.2, p.y)*(1.0 - 0.3*p.x*p.x) - 0.12*smoothstep(-0.5, -1.3, p.y);
  float s = (p.z - z0)*0.8;
  float slab = max(s, z0 - 0.9 - p.z);
  float op = almond(p.xy);
  float d = smax(slab, -op, 0.09);
  d -= 0.012*sin(p.y*24.0 + p.x*3.0)*smoothstep(0.25, 0.0, abs(op))*step(0.0, p.y);   // lid crease
  vec2 r = vec2(d, 30.0);
  float l = lashes(p); if (l < r.x) r = vec2(l, 31.0);
  return r;
}
// ---------- retina fly-over (uScene 2): fundus on the plane y = 0
float vessels(vec2 x, out float big){
  vec2 c = x - vec2(0.0, 0.0); float r = length(c), th = atan(c.y, c.x);
  float v = 0.0; big = 0.0;
  for (int k = 0; k < 9; k++){
    float fk = float(k);
    float a0 = fk*0.698 + 0.3*h1(fk);
    float tk = a0 + 0.35*sin(r*0.55 + fk*1.7) + 0.12*sin(r*1.9 + fk);
    float dth = mod(th - tk + PI, TAU) - PI;
    float w = 0.11*exp(-r*0.09)*(0.7 + 0.3*h1(fk + 3.0));
    float d = abs(dth)*r;
    v = max(v, smoothstep(w, w*0.45, d)*smoothstep(0.3, 0.9, r)); big = max(big, smoothstep(w, w*0.45, d));
    for (int j = 0; j < 2; j++){                      // two branches per vessel
      float r0 = 2.0 + 3.5*h1(fk*3.0 + float(j)), s = (h1(fk*5.0 + float(j)) > 0.5 ? 1.0 : -1.0);
      float tb = tk + s*0.55*smoothstep(r0, r0 + 4.0, r) + 0.2*sin(r*1.2 + fk + float(j));
      float db = abs(mod(th - tb + PI, TAU) - PI)*r, wb = w*0.6;
      v = max(v, smoothstep(wb, wb*0.45, db)*step(r0, r));
    }
  }
  return v;
}
vec2 map(vec3 p){
  if (uScene == 2) return vec2(p.y - 0.04*fbm3(vec3(p.xz*0.6, 1.0), 3), 40.0);
  if (uScene == 1) return eye(p, true);
  vec2 r = eye(p, false);
  vec2 f = face(p); if (f.x < r.x) r = f;
  return r;
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  bool cat = uP[4] > 0.5;
  if (id > 39.5){
    float big; float v = vessels(p.xz, big);
    float rr = length(p.xz);
    vec3 fundus = mix(vec3(0.75, 0.22, 0.06), vec3(0.95, 0.42, 0.12), fbm3(vec3(p.xz*1.5, 2.0), 4));
    fundus = mix(fundus, vec3(1.0, 0.85, 0.5), smoothstep(0.9, 0.5, rr));                  // optic disc
    fundus *= 0.85 + 0.15*smoothstep(0.3, 0.7, fbm3(vec3(p.xz*9.0, 5.0), 3));             // choroid mottle
    vec3 vc = mix(vec3(0.45, 0.02, 0.02), vec3(0.6, 0.05, 0.04), big);
    m.alb = mix(fundus, vc, v); m.rough = 0.35; m.spec = 0.6; m.sss = 0.6; m.sssCol = vec3(1.0, 0.3, 0.2);
    m.emit = vec3(0.35, 0.02, 0.01)*v*(0.5 + 0.5*pow(0.5 + 0.5*sin(uP[0]*7.0 - rr*0.8), 6.0))*0.6;   // pulse of blood
    return m;
  }
  if (id < 20.5){
    vec3 q = gazeLoc(p); float rl = length(q);
    if (rl < 0.925){
      // inside of the eye: the retina (red) or the cat's tapetum (green-gold mirror)
      vec3 back = cat ? vec3(0.35, 1.0, 0.4) : vec3(1.0, 0.07, 0.03);
      m.alb = back*0.15; m.rough = 0.6;
      m.emit = back*uP[3]*(cat ? 2.0 : 1.1);
      if (uScene == 1){
        m.alb = vec3(0.6, 0.12, 0.08); m.emit = vec3(0.5, 0.04, 0.02)*(0.25 + uP[6]);
        float v0 = smoothstep(0.03, 0.0, abs(sin(atan(q.y, -q.z)*9.0 + q.z*3.0)*0.12)) * step(q.z, 0.3);
        m.alb = mix(m.alb, vec3(0.35, 0.02, 0.02), v0*0.8);
      }
      return m;
    }
    // sclera: wet white with faint veins near the edge
    float ang = atan(q.y, q.x), rad = length(q.xy);
    float vn = smoothstep(0.02, 0.0, abs(fbm3(vec3(ang*3.0, q.z*6.0, 1.0), 4) - 0.5) - 0.0)*smoothstep(0.55, 0.95, rad)*smoothstep(0.2, 0.7, q.z);
    m.alb = mix(vec3(0.86, 0.83, 0.8), vec3(0.75, 0.2, 0.15), vn*0.6); m.rough = 0.18; m.sss = 0.6; m.sssCol = vec3(1.0, 0.75, 0.7);
    if (uScene == 1 && abs(q.x) < 0.004){                                // the cut face: sclera / choroid / retina
      m.alb = rl > 0.965 ? vec3(0.9, 0.88, 0.85) : (rl > 0.94 ? vec3(0.4, 0.05, 0.04) : vec3(0.85, 0.35, 0.3));
      m.rough = 0.5;
    }
    return m;
  }
  if (id < 21.5){
    vec3 q = gazeLoc(p); float r = length(q.xy)/0.52, a = atan(q.y, q.x);
    float fib = fbm3(vec3(a*14.0, r*3.0, 0.0), 4), crypt = fbm3(vec3(a*6.0, r*9.0, 3.0), 3);
    vec3 c0 = cat ? vec3(0.55, 0.62, 0.08) : vec3(0.18, 0.38, 0.5), c1 = cat ? vec3(0.85, 0.7, 0.15) : vec3(0.42, 0.62, 0.68);
    vec3 col = mix(c0, c1, smoothstep(0.3, 0.75, fib));
    col = mix(col, cat ? vec3(0.6, 0.35, 0.05) : vec3(0.55, 0.42, 0.2), smoothstep(0.45, 0.2, r)*0.55);   // collarette
    col *= mix(0.3, 1.0, smoothstep(1.0, 0.88, r));                                                       // limbal ring
    col *= 0.75 + 0.35*smoothstep(0.35, 0.7, crypt);
    m.alb = col; m.rough = 0.45; m.spec = 0.5;
    if (uScene == 1 && abs(q.x) < 0.004){ m.alb = vec3(0.25, 0.2, 0.18); }
    return m;
  }
  if (id < 22.5){ m.ior = 1.376; m.alb = vec3(1.0); m.absorb = vec3(0.02); return m; }
  if (id < 23.5){ m.alb = vec3(0.85, 0.8, 0.65); m.rough = 0.2; m.sss = 1.0; m.sssCol = vec3(1.0, 0.95, 0.8); m.emit = vec3(0.04, 0.035, 0.02); return m; }
  if (id < 30.5){
    // skin (human) or fur (cat)
    if (cat){
      float st = smoothstep(0.35, 0.6, sin(p.x*16.0 + p.y*5.0 + 4.0*fbm3(p*3.0, 3))*0.5 + 0.5);
      float hair = fbm3(p*vec3(60.0, 60.0, 8.0), 3);
      m.alb = mix(vec3(0.55, 0.32, 0.12), vec3(0.18, 0.1, 0.05), st)*(0.7 + 0.5*hair); m.rough = 0.8; m.spec = 0.3;
      return m;
    }
    float pores = noise3(p*140.0), mot = fbm3(p*6.0, 4);
    m.alb = vec3(0.72, 0.5, 0.4)*(0.9 + 0.12*mot)*(0.96 + 0.06*pores);
    float lidRim = smoothstep(0.08, 0.0, almond(p.xy) + 0.01);
    m.alb = mix(m.alb, vec3(0.75, 0.38, 0.33), lidRim*0.6);
    m.rough = 0.42 + 0.1*pores - 0.25*lidRim; m.spec = 0.7; m.sss = 0.85; m.sssCol = vec3(1.0, 0.45, 0.32);
    return m;
  }
  m.alb = vec3(0.025, 0.02, 0.018); m.rough = 0.45;      // lashes
  return m;
}
`;

// ---------------------------------------------------------------- JS side
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
function cam(pos, tgt, fov = 30, aper = 0.01, roll = 0) { return { pos, tgt, fov, aper, roll, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
// o: {room, pupil, glow, cat, fill, beam, yaw, pitch}
const P = (t, o = {}) => [t, o.room ?? 1, o.pupil ?? 0.14, o.glow ?? 0, o.cat ? 1 : 0, o.fill ?? 0, o.beam ?? 0];
const V = (o = {}) => [[o.yaw ?? 0, o.pitch ?? 0, 0, 0]];
const FRONT = (d = 7.6, dx = 0, dy = 0) => cam([dx, 0.08 + dy, d], [dx * 0.3, 0.02, 0.6], 30, 0.012);
// flash: a 2D white-out with a fast decay + 4-point flare at the lens position
const flashA = (t, tf) => (t < tf ? 0 : Math.exp(-(t - tf) * 9));
function flash(ctx, t, tf, a = 1) {
  const k = flashA(t, tf) * a; if (k <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k * 0.85; ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.restore();
}
// glow from the flash fades slower in the eye (it IS the photo moment): hold it
const hold = (t, tf, dur = 1e9) => (t < tf ? 0 : 1 - clamp(inv(tf + dur, tf + dur + 0.4, t)));

// ---------------------------------------------------------------- scenes
RLKIT.scenes.hook = {
  sfx(sc, S) { S('shutter', 0.3); S('flash', 0.32); S('creepy', 0.55); S('stamp', T('flash photos') + 0.1); },
  gl(sc, t, lt) {
    const k = ease.out(clamp(lt / 4));
    return { cam: FRONT(8.6 - 1.2 * k), P: P(t, { room: 0.35, pupil: 0.27, glow: hold(t, 0.32), fill: flashA(t, 0.32) * 1.2 }), V: V({ yaw: 0.02 * Math.sin(t * 2) }) };
  },
  ui(ctx, sc, t) {
    flash(ctx, t, 0.32);
    stamp(ctx, t, T('flash photos') + 0.1, sc.T.end + 0.3, 'RED EYE', W / 2, 330, { size: 110, col: RLKIT.accent, rot: -0.05 });
  },
  review: (sc) => [0.9, sc.T.end - 0.3],
};
RLKIT.scenes.blood = {
  sfx(sc, S) { S('creepy', sc.T.at + 0.1); S('heartbeat', T('your blood') - 0.05); S('stamp', T('your blood') + 0.15); S('heartbeat', T('your blood') + 0.75); },
  gl(sc, t, lt) {
    const k = ease.inOut(clamp(lt / 4));
    return { cam: FRONT(6.6 - 1.3 * k, 0, -0.03 * k), P: P(t, { room: 0.35, pupil: 0.27, glow: 1 }), V: V() };
  },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, T('your blood') - 0.1, 'NOT A DEMON', W / 2, 300, 84, { ls: '6px' });
    stamp(ctx, t, T('your blood') + 0.15, sc.T.end + 0.2, "IT'S YOUR BLOOD", W / 2, 330, { size: 78, col: RLKIT.accent, rot: -0.04 });
  },
};
RLKIT.scenes.dark = {
  sfx(sc, S) { S('whooshDown', sc.T.at + 0.1); S('riser', T('open wide') - 0.3); S('tick', T('catch more') + 0.1); },
  gl(sc, t, lt) {
    const room = 1 - 0.75 * E(t, sc.T.at, sc.T.at + 0.8), pupil = 0.13 + 0.14 * E(t, T('open wide') - 0.4, T('catch more') + 0.2);
    const k = ease.inOut(clamp(lt / 5));
    return { cam: FRONT(5.4 - 0.5 * k), P: P(t, { room: 0.4 + room * 0.6, pupil }), V: V() };
  },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, 'DARK ROOM', W / 2, 270, 90, { ls: '8px' });
    title(ctx, t, T('open wide') - 0.1, sc.T.end + 0.2, 'pupils open wide', W / 2, 385, 60, { col: '#9fd3ff' });
    const c = project([0, 0, 1.0]), r = 0.13 + 0.14 * E(t, T('open wide') - 0.4, T('catch more') + 0.2);
    const a = fade(t, T('open wide') - 0.2, sc.T.end + 0.2), rr = Math.abs(project([r * 1.12, 0, 1.0])[0] - c[0]);
    ctx.save(); ctx.globalAlpha = a * 0.9; ctx.strokeStyle = '#9fd3ff'; ctx.lineWidth = 3; ctx.setLineDash([10, 10]);
    ctx.beginPath(); ctx.arc(c[0], c[1], rr + 18, 0, TAU); ctx.stroke(); ctx.restore();
  },
  review: (sc) => [sc.T.at + 0.6, sc.T.end - 0.2],
};
RLKIT.scenes.flash = {
  sfx(sc, S) { S('shutter', T('flash fires') - 0.05); S('flash', T('flash fires')); S('stamp', T('too fast') + 0.05); },
  gl(sc, t, lt) {
    const tf = T('flash fires');
    const k = ease.inOut(clamp(lt / 5));
    return { cam: FRONT(5.2 + 1.6 * k), P: P(t, { room: 0.4, pupil: 0.27, glow: hold(t, tf), fill: flashA(t, tf) * 1.2 }), V: V() };
  },
  ui(ctx, sc, t) {
    flash(ctx, t, T('flash fires'));
    title(ctx, t, T('flash fires') + 0.15, sc.T.end + 0.2, 'FLASH: 1/1000 s', W / 2, 270, 70, { ls: '4px' });
    title(ctx, t, T('too fast') - 0.05, sc.T.end + 0.2, 'pupil needs ~1/3 s', W / 2, 375, 56, { col: '#9fd3ff' });
    stamp(ctx, t, T('too fast') + 0.05, sc.T.end + 0.2, 'TOO FAST', W / 2, 1150, { size: 80, col: RLKIT.accent, rot: -0.05 });
  },
};
// cut-away: side view, +z (towards the camera/flash) is screen-left
const CUT = (k, d = 7.4) => cam([d, 0.25, -0.1 - 0.3 * k], [0, 0, -0.05 - 0.2 * k], 30, 0.008);
function beamPts(back) {
  const pts = back ? [[0, -0.02, -0.92], [0, 0.0, 0.45], [0, 0.04, 0.95], [0, 0.12, 3.4]] : [[0, 0.16, 3.4], [0, 0.06, 0.95], [0, 0.02, 0.45], [0, -0.02, -0.92]];
  return pts.map((q) => project([0.02, q[1], q[2]]).slice(0, 2));
}
RLKIT.scenes.inside = {
  sfx(sc, S) { S('whoosh', sc.T.at + 0.05); S('riser', T('straight through') - 0.3); S('ding', T('back of your') + 0.05); },
  gl(sc, t, lt) {
    const k = ease.inOut(clamp(lt / 5));
    return { cam: CUT(k), P: P(t, { room: 0.9, pupil: 0.27, beam: E(t, T('back of your'), T('back of your') + 0.5) }), V: V(), id: 1 };
  },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, 'INSIDE YOUR EYE', W / 2, 270, 76, { ls: '4px' });
    const k = clamp(inv(T('straight through') - 0.3, T('back of your') + 0.1, t));
    glowLine(ctx, beamPts(false), k, 8, '#ffffff', { head: k < 0.99, alpha: fade(t, sc.T.at, sc.T.end + 0.2) });
    const p = project([0, 0.02, 0.98]), b = project([0, -0.02, -0.92]), l = project([0, 0.4, 0.45]);
    callout(ctx, t, T('the pupil') - 0.2, sc.T.end + 0.2, 'pupil', p[0] - 40, p[1] - 260, p[0], p[1] - 10, { size: 36 });
    callout(ctx, t, sc.T.at + 0.5, sc.T.end + 0.2, 'lens', l[0] + 20, l[1] - 330, l[0], l[1], { size: 32 });
    callout(ctx, t, T('back of your') - 0.1, sc.T.end + 0.2, 'retina', b[0] + 20, b[1] + 280, b[0] - 4, b[1] + 10, { size: 36, below: true, col: RLKIT.accent });
  },
  review: (sc) => [sc.T.at + 0.6, T('back of your') + 0.3],
};
RLKIT.scenes.vessels = {
  sfx(sc, S) { S('heartbeat', sc.T.at + 0.3); S('heartbeat', sc.T.at + 1.15); S('stamp', T('blood vessels') + 0.05); S('heartbeat', T('blood vessels') + 0.7); },
  gl(sc, t, lt) {
    const k = ease.inOut(clamp(lt / 6));
    return { cam: cam([1.5 - 3.5 * k, 5.2 - 1.2 * k, 6.5 - 2.5 * k], [-0.5 - 2.2 * k, 0, 1.0 - 1.0 * k], 40, 0.03), P: P(t), V: V(), id: 2 };
  },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, 'THE BACK OF YOUR EYE', W / 2, 270, 64, { ls: '4px' });
    stamp(ctx, t, T('blood vessels') + 0.05, sc.T.end + 0.2, 'BLOOD VESSELS', W / 2, 400, { size: 76, col: RLKIT.accent, rot: -0.04 });
  },
  review: (sc) => [sc.T.at + 0.6, sc.T.end - 0.2],
};
RLKIT.scenes.back = {
  sfx(sc, S) { S('whoosh', sc.T.at + 0.1); S('ding', T('comes straight back') + 0.1); S('shutter', T('the camera') + 0.05); },
  gl(sc, t, lt) {
    const k = ease.inOut(clamp(lt / 5));
    return { cam: CUT(1 - k, 7.0 + 0.6 * k), P: P(t, { room: 0.9, pupil: 0.27, beam: 1 }), V: V(), id: 1 };
  },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, 'BOUNCES OFF THE RED', W / 2, 270, 66, { ls: '4px', col: RLKIT.accent });
    glowLine(ctx, beamPts(false), 1, 5, 'rgba(255,255,255,0.6)', { alpha: fade(t, sc.T.at, sc.T.end + 0.2) * 0.6 });
    const k = clamp(inv(T('comes straight back') - 0.4, T('the camera') + 0.2, t));
    glowLine(ctx, beamPts(true), k, 9, '#ff3b2e', { head: k < 0.99, alpha: fade(t, sc.T.at, sc.T.end + 0.2) });
    const cpt = beamPts(true)[3];
    callout(ctx, t, T('the camera') - 0.1, sc.T.end + 0.2, 'camera', Math.max(150, cpt[0] + 40), cpt[1] - 220, Math.max(60, cpt[0]), cpt[1], { size: 38 });
  },
  review: (sc) => [sc.T.at + 0.6, T('the camera') + 0.2],
};
RLKIT.scenes.twice = {
  sfx(sc, S) { S('flash', T('flash twice') + 0.1); S('flash', T('first flash') + 0.05); S('tick', T('shrinks') + 0.1); S('shutter', sc.T.end - 0.25); S('flash', sc.T.end - 0.2); },
  gl(sc, t, lt) {
    const f1 = T('flash twice') + 0.1, sh = E(t, T('shrinks') - 0.3, T('shrinks') + 0.5), pupil = 0.27 - 0.15 * sh;
    const f2 = sc.T.end - 0.2;
    return { cam: FRONT(6.4 - 0.6 * ease.inOut(clamp(lt / 5))), P: P(t, { room: 0.4, pupil, glow: hold(t, f1, 0.15) + (t > f2 ? 0.08 : 0), fill: flashA(t, f1) + flashA(t, T('first flash') + 0.05) * 0.8 + flashA(t, f2) }), V: V() };
  },
  ui(ctx, sc, t) {
    flash(ctx, t, T('flash twice') + 0.1, 0.8); flash(ctx, t, T('first flash') + 0.05, 0.6); flash(ctx, t, sc.T.end - 0.2, 0.8);
    title(ctx, t, T('flash twice') - 0.1, sc.T.end + 0.2, 'FLASH TWICE', W / 2, 270, 86, { ls: '6px' });
    title(ctx, t, T('first flash') - 0.05, sc.T.end + 0.2, '1st flash: pupils shrink', W / 2, 380, 54, { col: '#9fd3ff' });
  },
  review: (sc) => [T('first flash') + 0.4, sc.T.end - 0.1],
};
RLKIT.scenes.cat = {
  sfx(sc, S) { S('meow', sc.T.at + 0.2); S('flash', T('glow green') - 0.05); S('stamp', T('a mirror') + 0.05); S('ding', T('inside their') + 0.1); },
  gl(sc, t, lt) {
    const tf = T('glow green') - 0.05, k = ease.out(clamp(lt / 6));
    return { cam: FRONT(7.4 - 1.1 * k), P: P(t, { room: 0.35, pupil: 0.3, glow: hold(t, tf), cat: true, fill: flashA(t, tf) }), V: V({ yaw: 0.03 * Math.sin(t * 1.5) }) };
  },
  ui(ctx, sc, t) {
    flash(ctx, t, T('glow green') - 0.05, 0.8);
    title(ctx, t, sc.T.at + 0.1, DURATION + 1, 'AND CATS?', W / 2, 270, 90, { ls: '6px' });
    stamp(ctx, t, T('a mirror') + 0.05, DURATION + 1, 'A MIRROR INSIDE', W / 2, 400, { size: 72, col: '#7dff8a', rot: -0.04 });
  },
  review: (sc) => [sc.T.at + 0.5, T('a mirror') + 0.3, DURATION - 0.2],
};
