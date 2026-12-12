// Real kit: "This Comet Came From Another Star" (shorts/comet-visitor). A rocky icy nucleus with an emissive gas coma and tail
// against stars, a gold hexagon mirror for Webb, two glowing atoms (hydrogen vs deuterium) and bars comparing heavy hydrogen.
// Artistic rendering: no real close-up image of the nucleus exists, so the upload notes say so.
'use strict';
RLKIT.accent = '#7fd8ff';
RLKIT.spp = 12;
RLKIT.shutter = 0.3;
RLKIT.look = { bloom: 0.55, vig: 0.3, grain: 0.018, sat: 1.05 };
RLKIT.glsl = `
#define MAXT 70.0
#define STEPS 160
#define HAS_VOLUME
// uScene 0 comet, 1 webb, 2 atoms, 3 ice. uP: 0 time, 1 tail strength, 2 sparkle, 3 neutron show, 4 frost, 5 blue fade, 6 nucleus spin, 7 orbit t
const int NLIGHT = 2;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  if (i == 0){ L = normalize(vec3(0.75, 0.35, 0.55)); col = vec3(4.6, 4.3, 4.0); dist = 40.0; soft = 14.0; }
  else { L = normalize(vec3(-0.75, 0.2, 0.6)); col = vec3(0.75, 0.85, 1.05); dist = 40.0; soft = 8.0; }
}
vec3 ambient(vec3 n){ return vec3(0.012, 0.016, 0.03); }
vec3 stars(vec3 d){
  vec3 q = d*190.0; ivec3 i = ivec3(floor(q)); float r = h3(i);
  float s = r > 0.9975 ? smoothstep(0.42, 0.0, length(fract(q) - 0.5)) : 0.0;
  vec3 c = mix(vec3(0.7, 0.8, 1.0), vec3(1.0, 0.8, 0.6), h3(i + 3));
  float neb = pow(fbm3(d*2.4 + 3.0, 5), 3.0);
  return c*s*(1.5 + 5.0*h3(i + 7)) + vec3(0.11, 0.17, 0.34)*neb*1.1;
}
vec3 env(vec3 d){ vec3 c = stars(d); if (BOUNCE == 1){ c += vec3(1.5, 1.4, 1.3)*smoothstep(0.75, 1.0, dot(d, normalize(vec3(0.75, 0.35, 0.55))));
  if (uScene == 1) c += vec3(1.1, 1.0, 0.9)*(0.35 + 0.65*smoothstep(0.3, -0.5, d.y)) + vec3(3.0)*smoothstep(0.86, 0.95, dot(d, normalize(vec3(0.5, 0.2, 0.84)))); } return c; }
float nucleus(vec3 p){
  p.xz = rot(uP[6])*p.xz; p.xy = rot(0.3)*p.xy;
  float r0 = length(p*vec3(1.0, 1.3, 1.12));
  if (r0 > 1.8) return (r0 - 1.5)*0.7;
  float d = r0 - 1.0 - 0.34*fbm3(p*1.1 + 2.0, 3) - 0.1*fbm3(p*3.6, 3);
  d += 0.14*smoothstep(0.32, 0.0, length(p - vec3(0.5, 0.4, 0.5)));
  return d*0.6;
}
float hexMirror(vec3 p){
  vec3 q = p - vec3(0.0, 2.2, 0.0); q.yz = rot(1.45)*q.yz; q.xz = rot(uP[7])*q.xz;
  vec2 h = vec2(1.0, 1.732), u = q.xz/0.5;
  vec2 a = mod(u, h) - h*0.5, b = mod(u - h*0.5, h) - h*0.5;
  vec2 g = dot(a, a) < dot(b, b) ? a : b; vec2 c = u - g;
  float hx = max(abs(g.x)*0.866 + abs(g.y)*0.5, abs(g.y)) ;
  float flat2 = max(abs(g.y)*0.866 + abs(g.x)*0.5, abs(g.x));
  float R = length(c); if (R > 3.0 || R < 0.4) return max(length(q.xz) - 2.0, abs(q.y) - 0.03);
  return max(flat2 - 0.47, abs(q.y) - 0.03)*0.5;
}
float atoms(vec3 p, out float id){
  id = 6.0; float d = length(p - vec3(-1.15, 2.2, 0.0)) - 0.34;
  float e = 1e5;
  vec3 o = vec3(cos(uP[0]*2.2), 0.28*sin(uP[0]*2.2), sin(uP[0]*2.2))*1.0;
  vec3 q = vec3(-1.15, 2.2, 0.0) + o; e = length(p - q) - 0.06;
  vec3 c2 = vec3(1.15, 2.2, 0.0);
  float d2 = length(p - c2 - vec3(-0.26, 0.0, 0.0)) - 0.34;
  float n = length(p - c2 - vec3(0.26*uP[3] + (1.0 - uP[3])*1.8, 0.2*(1.0 - uP[3]), 0.0)) - 0.34*smoothstep(0.0, 0.1, uP[3]);
  vec3 o2 = vec3(cos(uP[0]*1.8 + 2.0), 0.3*sin(uP[0]*1.8 + 2.0), sin(uP[0]*1.8 + 2.0))*1.0;
  e = min(e, length(p - c2 - o2) - 0.06);
  float r = min(min(d, d2), min(n, e));
  if (r == n) id = 7.0; else if (r == e) id = 8.0;
  return r;
}
vec3 latt(vec3 p){ vec3 q = p - vec3(0.0, 2.2, 0.0); q.xz = rot(uP[0]*0.18)*q.xz; q.xy = rot(0.35)*q.xy; return q; }
float crystal(vec3 p){ vec3 q = latt(p); float b = length(q) - 2.1; if (b > 0.3) return b; vec3 id = floor(q/0.44 + 0.5); if (length(id*0.44) > 1.8) return 0.1; return length(q - id*0.44) - 0.15; }
vec2 map(vec3 p){
  if (uScene == 0){ return vec2(nucleus(p), 2.0); }
  if (uScene == 1){ return vec2(hexMirror(p), 3.0); }
  if (uScene == 2){ float id; float d = atoms(p, id); return vec2(d, id); }
  return vec2(crystal(p), 9.0);
}
vec4 volume(vec3 ro, vec3 rd, float tmax, float jit){
  if (uScene != 0){ return vec4(0.0, 0.0, 0.0, 1.0); }
  vec3 col = vec3(0.0); float tr = 1.0, ds = 0.0;
  const int N = 26; float tm = min(tmax, 36.0), dt = tm/float(N);
  vec3 axis = normalize(vec3(-0.75, -0.35, -0.55));
  for (int i = 0; i < N; i++){
    vec3 p = ro + rd*((float(i) + jit)*dt);
    float s = dot(p, axis), r = length(p - axis*s);
    float n = fbm3(p*0.55 + vec3(uP[0]*0.12, 0.0, 0.0) - axis*uP[0]*0.35, 4);
    float coma = 0.3*exp(-dot(p, p)*0.42);
    float width = 0.75 + 0.12*max(s, 0.0);
    float tail = s > 0.0 ? uP[1]*0.5*exp(-r*r/(width*width))*exp(-s*0.08) : 0.0;
    float dens = (coma + tail)*(0.05 + 3.2*n*n*n);
    vec3 c = mix(vec3(0.75, 0.9, 1.0), vec3(0.32, 0.62, 1.0), smoothstep(0.0, 8.0, s));
    col += tr*c*dens*dt*0.8; tr *= exp(-dens*dt*0.06);
  }
  return vec4(col, tr);
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (id < 2.5){
    float g = fbm3(p*5.0, 4);
    m.alb = mix(vec3(0.035, 0.035, 0.04), vec3(0.2, 0.21, 0.24), smoothstep(0.42, 0.62, g)); m.rough = 0.72; m.spec = 0.5;
    float fr = smoothstep(0.55, 0.66, fbm3(p*12.0, 3)); m.alb = mix(m.alb, vec3(0.7, 0.85, 1.0), fr*0.6); m.rough = mix(m.rough, 0.25, fr);
    m.emit = vec3(0.5, 0.8, 1.0)*uP[2]*pow(fbm3(p*30.0 + uP[0], 2), 6.0)*30.0*fr;
  } else if (id < 3.5){ m.alb = vec3(1.0, 0.76, 0.33); m.metal = 1.0; m.rough = 0.14; }
  else if (id < 6.5){ m.alb = vec3(0.2, 0.4, 1.0); m.rough = 0.25; m.emit = vec3(0.2, 0.42, 1.0)*0.55; m.sss = 0.5; }
  else if (id < 7.5){ m.alb = vec3(1.0, 0.45, 0.15); m.rough = 0.25; m.emit = vec3(1.0, 0.52, 0.16)*1.4; m.sss = 0.5; }
  else if (id < 8.5){ m.emit = vec3(0.8, 0.95, 1.0)*3.0; m.alb = vec3(1.0); }
  else { vec3 q = latt(p), idc = floor(q/0.44 + 0.5); bool hv = h3(ivec3(idc) + 40) < 0.3*uP[3];
    m.alb = hv ? vec3(1.0, 0.5, 0.15) : vec3(0.35, 0.65, 1.0); m.rough = 0.2; m.spec = 1.0; m.emit = m.alb*(hv ? 1.3 : 0.32); }
  return m;
}
`;
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const ICE = RLKIT.accent, ORG = '#ff9d4d';
function cam(pos, tgt, fov = 34, aper = 0.0) { return { pos, tgt, fov, aper, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const P = (o = {}, t = 0) => [t, o.tail ?? 1, o.spark ?? 0, o.neut ?? 1, 0, 0, t * 0.07 + (o.spin ?? 0), o.orb ?? 0];

RLKIT.under = (ctx) => { const b = ctx.createLinearGradient(0, 1380, 0, 1680); b.addColorStop(0, 'rgba(2,4,12,0)'); b.addColorStop(0.5, 'rgba(2,4,12,0.6)'); b.addColorStop(1, 'rgba(2,4,12,0)'); ctx.fillStyle = b; ctx.fillRect(0, 1380, W, 300); };
RLKIT.scenes.hook = {
  sfx(sc, S) { S('riser', 0.1); S('stamp', T('not from here')); S('blip', T('Atlas')); S('boom', T('another star')); },
  gl(sc, t, lt) { const k = lt / Math.max(0.1, sc.T.end - sc.T.at); const c = cam([-8.5 + 1.2 * k, 1.8, 13.5 - 1.5 * k], [-1.3, -0.5, -1.0], 34); c.roll = 0.95; return { id: 0, cam: c, P: P({}, t) }; },
  ui(ctx, sc, t) { title(ctx, t, T('not from here') - 0.15, T('called') - 0.1, 'NOT FROM HERE', W / 2, 310, 112, { ls: '3px', maxW: 1000 });
    title(ctx, t, T('Atlas') - 0.2, sc.T.end + 0.3, '3I/ATLAS', W / 2, 290, 118, { col: ICE, ls: '4px' });
    title(ctx, t, T('another star') - 0.15, sc.T.end + 0.3, 'FROM ANOTHER STAR', W / 2, 410, 72, { ls: '3px', maxW: 1000 }); },
};
RLKIT.scenes.three = {
  sfx(sc, S) { for (let i = 0; i < 3; i++) S('ding', T('three visitors') + i * 0.16, { gain: -6 }); },
  gl(sc, t, lt) { const c = cam([-15 + 0.4 * lt, 3, 24], [-3.6, -1.6, -2.6], 34); c.roll = 1.15; return { id: 0, cam: c, P: P({}, t) }; },
  ui(ctx, sc, t) { title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.3, 'INTERSTELLAR VISITORS EVER FOUND', W / 2, 260, 50, { ls: '2px', maxW: 1000 });
    title(ctx, t, T('three visitors') - 0.1, sc.T.end + 0.3, '3', W / 2, 410, 220, { col: ICE }); },
};
RLKIT.scenes.webb = {
  sfx(sc, S) { S('blip', T('pointed')); S('whoosh', T('Webb') - 0.2); S('ding', T('strange')); },
  gl(sc, t, lt) { return { id: 1, cam: cam([0.8, 3.0, 13.0 - 0.25 * lt], [0, 2.9, 0], 34), P: P({ orb: 0.05 * lt }, t) }; },
  ui(ctx, sc, t) { title(ctx, t, T('Webb') - 0.3, sc.T.end + 0.3, 'JAMES WEBB TELESCOPE', W / 2, 270, 70, { ls: '3px', maxW: 1000 });
    title(ctx, t, T('strange') - 0.1, sc.T.end + 0.3, 'found something strange', W / 2, 375, 58, { weight: 600, col: ICE }); },
};
RLKIT.scenes.heavy = {
  sfx(sc, S) { S('ding', T('heavy hydrogen')); },
  gl(sc, t, lt) { return { id: 3, cam: cam([0.5 * Math.sin(lt * 0.3), 2.8, 9.0], [0, 2.75, 0], 34), P: P({ neut: E(t, T('packed') - 0.1, T('heavy hydrogen') + 0.3) }, t) }; },
  ui(ctx, sc, t) { title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.3, 'ITS ICE IS PACKED WITH', W / 2, 270, 62, { ls: '3px', maxW: 1000 });
    title(ctx, t, T('heavy hydrogen') - 0.1, sc.T.end + 0.3, 'HEAVY HYDROGEN', W / 2, 380, 92, { col: ORG, ls: '3px', maxW: 1000 }); },
};
RLKIT.scenes.atom = {
  sfx(sc, S) { S('blip', T('normal')); S('riser', T('extra') - 0.4); S('stamp', T('middle')); },
  gl(sc, t, lt) { return { id: 2, cam: cam([0.2, 2.3, 12.0], [0, 2.2, 0], 34), P: P({ neut: ease.out(clamp(inv(T('extra') - 0.1, T('middle') + 0.1, t))) }, t) }; },
  ui(ctx, sc, t) { const a = project([-1.15, 0.95, 0]), b = project([1.15, 0.95, 0]);
    title(ctx, t, sc.T.at + 0.2, sc.T.end + 0.3, 'NORMAL', a[0], a[1] + 40, 50); title(ctx, t, T('extra') - 0.1, sc.T.end + 0.3, 'HEAVY', b[0], b[1] + 40, 50, { col: ORG });
    title(ctx, t, T('extra') - 0.1, sc.T.end + 0.3, '+1 EXTRA PIECE', W / 2, 330, 92, { col: ORG, ls: '3px', maxW: 1000 }); },
};
RLKIT.scenes.cold = {
  sfx(sc, S) { S('whoosh', sc.T.at + 0.1); S('blip', T('pushes')); S('blip', T('more of it')); S('ding', T('colder')); },
  gl(sc, t, lt) { return { id: 3, cam: cam([1.5 * Math.sin(0.4 + lt * 0.15), 2.8, 8.4 - 0.2 * lt], [0, 2.75, 0], 34), P: P({ neut: E(t, sc.T.at, T('colder') + 0.2) }, t) }; },
  ui(ctx, sc, t) { title(ctx, t, sc.T.at + 0.1, T('more of it') - 0.05, 'EXTREME COLD', W / 2, 300, 110, { ls: '3px', col: ICE });
    title(ctx, t, T('more of it') - 0.1, sc.T.end + 0.3, 'MORE HEAVY', W / 2, 270, 86, { ls: '3px', col: ORG });
    title(ctx, t, T('colder') - 0.1, sc.T.end + 0.3, '= COLDER BIRTHPLACE', W / 2, 385, 76, { ls: '2px', col: ICE, maxW: 1000 }); },
};
RLKIT.scenes.more = {
  sfx(sc, S) { for (let i = 0; i < 14; i++) S('blip', T('fourteen') - 0.2 + i * 0.07, { gain: -20 }); S('stamp', T('own solar')); },
  gl(sc, t, lt) { const c = cam([-6.5, 1.4, 10.5 - 0.15 * lt], [-0.6, -0.1, -0.5], 34); c.roll = 0.5; return { id: 0, cam: c, P: P({ spark: 0.8 }, t) }; },
  ui(ctx, sc, t) { const k = ease.out(clamp(inv(T('fourteen') - 0.2, T('fourteen') + 0.9, t))), a = fade(t, sc.T.at + 0.3, sc.T.end + 0.3), x0 = 170, y = 1200, full = 740, b2 = 53;
    title(ctx, t, T('fourteen') - 0.15, sc.T.end + 0.3, '≈14× MORE', W / 2, 310, 140, { col: ORG, ls: '3px' });
    if (a > 0) { ctx.save(); ctx.globalAlpha *= a;
      shadowText(ctx, 'OUR COMET 67P', x0, y - 50, 44, '#fff', { align: 'left', weight: 700 }); ctx.fillStyle = ICE; ctx.fillRect(x0, y - 20, b2, 36);
      shadowText(ctx, '3I/ATLAS', x0, y + 56, 44, '#fff', { align: 'left', weight: 700 }); ctx.fillStyle = ORG; ctx.fillRect(x0, y + 84, Math.max(b2, full * k), 36); ctx.restore(); }
  },
};
RLKIT.scenes.born = {
  sfx(sc, S) { S('ding', T('frozen')); S('stamp', T('billions')); },
  gl(sc, t, lt) { const c = cam([-6.5 - 0.3 * lt, 1.4, 9.5], [-0.6, -0.1, -0.4], 38); c.roll = 0.8; return { id: 0, cam: c, P: P({}, t) }; },
  ui(ctx, sc, t) { title(ctx, t, T('frozen') - 0.1, sc.T.end + 0.3, 'FORMED FROZEN', W / 2, 270, 92, { ls: '3px', col: ICE });
    title(ctx, t, T('billions') - 0.1, sc.T.end + 0.3, 'BILLIONS OF YEARS AGO', W / 2, 385, 68, { ls: '2px', maxW: 1000 }); },
};
RLKIT.scenes.leave = {
  sfx(sc, S) { S('whooshDown', T('leaving') - 0.2); S('stamp', T('never coming')); },
  gl(sc, t, lt) { const k = clamp(lt / 4.4), e = k * k; const c = cam([-8 - 9 * e, 1.8 + e, 13 + 22 * e], [-1.2 - 2.4 * e, -0.5 - e, -0.9 - 1.5 * e], 34); c.roll = 1.0; return { id: 0, cam: c, P: P({}, t) }; },
  ui(ctx, sc, t) { title(ctx, t, T('leaving') - 0.1, DURATION + 1, "IT'S LEAVING", W / 2, 280, 104, { ls: '4px' });
    stamp(ctx, t, T('never coming'), DURATION + 1, 'NEVER COMING BACK', W / 2, 420, { size: 76, col: ICE, rot: -0.04 }); },
};
