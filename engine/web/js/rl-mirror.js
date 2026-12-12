// Real kit: "Why Do Mirrors Flip Left and Right?" (shorts/mirror-flip). A wooden artist's mannequin (red glove on the
// right hand, a nose so front/back reads) in front of a brass-framed wall mirror in a warm studio.
// The mirror is exact: behind the glass the SDF is the scene reflected through z = 0 (a real mirror world with its own
// mirrored lights and shadows, not a one-bounce reflection), so the reflection is lit and shadowed like the real thing.
// Diagram mode (uP[1] = 1) removes the wall and shows the "reflection" as a blue ghost figure standing behind the glass,
// which can be squashed through the glass (z-scale s 1 -> -1 = inside out) or turned around (what we imagine).
'use strict';
RLKIT.accent = '#ffcf5a';
RLKIT.spp = 12;
RLKIT.expo = 1.0;
RLKIT.shutter = 0.5;
RLKIT.look = { bloom: 0.32, vig: 0.3, grain: 0.015, sat: 1.04 };

RLKIT.glsl = `
#define MAXT 50.0
#define STEPS 200
// uV[0]: real figure (x, z, yaw, raise right arm 0..1)      uV[1]: ghost (x, z, yaw, z-scale s)   uV[2]: ghost (on, raise, tint, pane glow)
// uV[3]: aperture (half w, y0, y1, -)
// uP: 0 time, 1 diagram mode (no wall, ghost visible), 2 head turn, 3 wall brightness
const int NLIGHT = 2;
bool MIRRORED = false;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  dist = 40.0;
  if (i == 0){ L = normalize(vec3(-0.75, 0.8, 0.12)); col = vec3(2.8, 2.6, 2.3); soft = 8.0; }
  else { L = normalize(vec3(0.7, 0.7, 0.1)); col = vec3(1.0, 1.1, 1.3); soft = 9.0; }
  if (uP[1] < 0.5 && p.z < 0.0) L.z = -L.z;     // the mirror world has mirrored lights
}
vec3 ambient(vec3 n){ return mix(vec3(0.055, 0.05, 0.045), vec3(0.17, 0.16, 0.15), 0.5 + 0.5*n.y); }
float box2(vec2 q, vec2 b, float s){ vec2 d = abs(q) - b; return 1.0 - smoothstep(-s, s, max(d.x, d.y)); }
vec3 env(vec3 d){
  vec3 c = mix(vec3(0.12, 0.105, 0.09), vec3(0.24, 0.22, 0.2), smoothstep(-0.2, 0.8, d.y));
  if (BOUNCE == 1){ float k = dot(d, normalize(vec3(-0.75, 0.8, 0.12))); c += vec3(3.0)*smoothstep(0.93, 0.96, k); }
  return c;
}
float sdEll(vec3 p, vec3 r){ float k0 = length(p/r), k1 = length(p/(r*r)); return k0*(k0 - 1.0)/k1; }
float seg(vec3 q, vec3 a, vec3 b, float r0, float r1){ vec3 pa = q - a, ba = b - a; float h = clamp(dot(pa, ba)/dot(ba, ba), 0.0, 1.0); return length(pa - ba*h) - mix(r0, r1, h); }
// mannequin in local space (faces +z, its right side is -x, 1.72 tall). part: 1 wood, 2 joint, 3 red glove
float figure(vec3 q, float raise, float head, out float part){
  part = 1.0;
  float b = length(q - vec3(0.0, 0.95, 0.0)) - 1.15;
  if (b > 0.2) return b;
  float d = 1e5, j = 1e5, gl = 1e5;
  d = min(d, sdEll(q - vec3(0.0, 1.3, 0.0), vec3(0.17, 0.19, 0.105)));
  d = min(d, seg(q, vec3(0.0, 1.08, 0.0), vec3(0.0, 1.2, 0.0), 0.085, 0.1));
  d = min(d, sdEll(q - vec3(0.0, 0.98, 0.0), vec3(0.155, 0.1, 0.095)));
  d = min(d, seg(q, vec3(0.0, 1.47, 0.0), vec3(0.0, 1.56, 0.01), 0.04, 0.035));
  vec3 hq = q - vec3(0.0, 1.65, 0.015); hq.xz = rot(head)*hq.xz;
  d = min(d, sdEll(hq, vec3(0.085, 0.11, 0.095)));
  d = smin(d, sdEll(hq - vec3(0.0, -0.005, 0.09), vec3(0.018, 0.03, 0.03)), 0.015);   // nose
  j = min(j, length(q - vec3(0.0, 1.13, 0.0)) - 0.075);
  for (int s = 0; s < 2; s++){
    float sg = s == 0 ? 1.0 : -1.0;
    vec3 H = vec3(0.09*sg, 0.93, 0.0), K = H + vec3(0.01*sg, -0.44, 0.0), A = K + vec3(0.0, -0.44, -0.02);
    d = min(d, seg(q, H, K, 0.065, 0.048));
    d = min(d, seg(q, K, A, 0.045, 0.032));
    d = min(d, sdEll(q - (A + vec3(0.0, -0.03, 0.06)), vec3(0.045, 0.03, 0.1)));
    j = min(j, min(length(q - H) - 0.06, length(q - K) - 0.05));
    j = min(j, length(q - A) - 0.035);
  }
  for (int s = 0; s < 2; s++){
    float sg = s == 0 ? 1.0 : -1.0;
    float r = s == 1 ? raise : 0.0;                         // s == 1 is the right arm (-x)
    vec3 S = vec3(0.205*sg, 1.42, 0.0);
    vec3 dirU = normalize(mix(vec3(0.12*sg, -1.0, 0.0), vec3(0.32*sg, 1.0, 0.05), r));
    vec3 dirF = normalize(mix(vec3(0.0, -1.0, 0.12), vec3(0.08*sg, 1.0, 0.02), r));
    vec3 E = S + dirU*0.29, Wr = E + dirF*0.27;
    d = min(d, seg(q, S, E, 0.042, 0.034));
    d = min(d, seg(q, E, Wr, 0.032, 0.026));
    float hand = sdEll(q - (Wr + dirF*0.07), vec3(0.034, 0.075, 0.048));
    if (s == 1) gl = min(gl, hand); else d = min(d, hand);
    j = min(j, min(length(q - S) - 0.05, length(q - E) - 0.038));
  }
  float r = min(d, min(j, gl));
  part = r == d ? 1.0 : (r == j ? 2.0 : 3.0);
  return r;
}
vec3 figLoc(vec3 p, vec4 f){ vec3 q = p - vec3(f.x, 0.0, f.y); q.xz = rot(-f.z)*q.xz; return q; }
float FPART = 1.0;
// everything on the real side of the glass (z > 0): floor, figure, mirror frame
vec2 realScene(vec3 p, bool withGhost){
  vec2 r = vec2(p.y, 1.0);
  float pt; float f = figure(figLoc(p, uV[0]), uV[0].w, uP[2], pt);
  if (f < r.x){ r = vec2(f, 10.0 + pt); }
  // brass frame around the aperture, sitting on the wall
  vec4 A = uV[3];
  vec2 c = vec2(0.0, 0.5*(A.y + A.z)), hb = vec2(A.x, 0.5*(A.z - A.y));
  vec3 fq = vec3(p.x - c.x, p.y - c.y, p.z - 0.03);
  float outer = sdBox(fq, vec3(hb + 0.09, 0.035)) - 0.01, inner = sdBox(fq, vec3(hb, 0.2));
  float fr = max(outer, -inner);
  if (fr < r.x) r = vec2(fr, 3.0);
  if (withGhost && uV[2].x > 0.5){
    vec4 g = uV[1]; float s = g.w;
    vec3 q = p; q.z /= s;                                   // squash through the glass (s -> -1 = mirror image)
    float k = min(1.0, abs(s));
    vec3 gq = figLoc(q, vec4(g.x, g.y, g.z, 0.0));
    float gd = figure(gq, uV[2].y, 0.0, pt)*k;
    if (gd < r.x){ r = vec2(gd, 20.0 + pt); }
  }
  return r;
}
vec2 map(vec3 p){
  vec4 A = uV[3];
  vec2 c = vec2(0.0, 0.5*(A.y + A.z)), hb = vec2(A.x, 0.5*(A.z - A.y));
  vec2 ad = abs(p.xy - c) - hb; float ap = length(max(ad, 0.0)) + min(max(ad.x, ad.y), 0.0);   // aperture, < 0 inside
  if (uP[1] > 0.5){
    // diagram: no wall; a thin glass pane in the frame, the ghost is a real object
    vec2 r = realScene(p, true);
    float pane = max(abs(p.z) - 0.006, ap);
    if (pane < r.x && !SHADOWING && uV[2].w > 0.75) r = vec2(pane, 4.0);
    float back = p.z + 4.5;                                // far studio wall
    if (back < r.x) r = vec2(back, 2.0);
    return r;
  }
  if (p.z >= 0.0){
    vec2 r = realScene(p, false);
    float wall = max(p.z, -ap); if (wall < r.x) r = vec2(wall, 2.0);
    return r;
  }
  if (ap > 0.0) return vec2(max(p.z, -ap), 2.0);           // inside the wall
  vec2 r = realScene(vec3(p.xy, -p.z), false);             // the mirror world
  if (-ap < r.x) r = vec2(-ap, 2.0);                       // side walls of the mirror box
  return r;
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  bool inMirror = uP[1] < 0.5 && p.z < -0.001;
  vec3 pp = inMirror ? vec3(p.xy, -p.z) : p;
  if (id < 1.5){
    float g = fbm3(pp*vec3(1.5, 1.0, 1.5), 3);
    m.alb = vec3(0.42, 0.38, 0.33)*(0.9 + 0.2*g); m.rough = 0.7; m.spec = 0.4;
    // painted wall-floor junction shadow + rug under the figure
    float rug = smoothstep(0.62, 0.6, length((pp.xz - vec2(uV[0].x, uV[0].y))*vec2(1.0, 1.25)));
    m.alb = mix(m.alb, vec3(0.32, 0.12, 0.09)*(0.85 + 0.3*fbm3(pp*14.0, 2)), rug); m.rough = mix(m.rough, 0.95, rug);
  } else if (id < 2.5){
    m.alb = vec3(0.5, 0.46, 0.41)*(0.93 + 0.1*fbm3(pp*2.0, 3)); m.rough = 0.85; m.spec = 0.3;   // plaster wall
  } else if (id < 3.5){
    m.alb = vec3(0.85, 0.66, 0.38); m.metal = 0.3; m.rough = 0.28 + 0.1*noise3(pp*vec3(40.0, 4.0, 4.0));   // brushed brass
  } else if (id < 4.5){
    m.alb = vec3(0.02, 0.025, 0.03); m.rough = 0.04; m.spec = 1.0; m.emit = vec3(0.25, 0.55, 0.8)*uV[2].w*0.15;  // pane
  } else {
    bool ghost = id > 19.5; float part = id - (ghost ? 20.0 : 10.0);
    vec3 q = ghost ? figLoc(p, vec4(uV[1].xyz, 0.0)) : figLoc(pp, uV[0]);
    float grain = fbm3(q*vec3(3.0, 26.0, 3.0), 3), ring = 0.5 + 0.5*sin(q.y*90.0 + grain*9.0);
    m.alb = vec3(0.72, 0.52, 0.32)*(0.82 + 0.12*ring + 0.12*grain); m.rough = 0.45; m.sss = 0.25; m.sssCol = vec3(1.0, 0.7, 0.45);
    if (part > 1.5 && part < 2.5){ m.alb *= 0.62; m.rough = 0.35; }
    if (part > 2.5){ m.alb = vec3(0.75, 0.05, 0.04); m.rough = 0.4; m.sss = 0.4; m.sssCol = vec3(1.0, 0.2, 0.15); }
    if (ghost){
      vec3 tint = uV[2].z > 0.5 ? vec3(1.0, 0.55, 0.15) : vec3(0.3, 0.65, 1.0);
      m.alb = mix(m.alb, tint*0.55, 0.65); m.emit = tint*0.12 + (part > 2.5 ? vec3(0.6, 0.02, 0.0) : vec3(0.0));
    }
  }
  if (inMirror){ m.alb *= vec3(0.86, 0.9, 0.88); m.emit *= 0.9; }
  return m;
}
`;

// ---------------------------------------------------------------- JS side
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const FZ = 1.45, AP = [0.78, 0.06, 2.3];
function cam(pos, tgt, fov = 34, aper = 0.012, roll = 0) { return { pos, tgt, fov, aper, roll, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
// fig: {x, z, raise, head}; ghost: {x, z, yaw, s, raise, orange, pane}
function V(fig = {}, ghost = null) {
  return [[fig.x ?? 0, fig.z ?? FZ, Math.PI, fig.raise ?? 0],
    ghost ? [ghost.x ?? 0, ghost.z ?? FZ, ghost.yaw ?? Math.PI, ghost.s ?? -1] : [0, 0, 0, 1],
    [ghost ? 1 : 0, ghost?.raise ?? fig.raise ?? 0, ghost?.orange ? 1 : 0, ghost?.pane ?? 0], [AP[0], AP[1], AP[2], 0]];
}
const P = (t, o = {}) => [t, o.diagram ? 1 : 0, o.head ?? 0, 1];
// right hand of the real figure in world space (figure faces -z, right side = +x)
const handW = (raise) => [0.205 + 0.1 * raise, lerp(0.9, 2.02, raise), FZ];
const mirW = (p) => [p[0], p[1], -p[2]];
const OVER = (k) => cam([1.25 - 0.3 * k, 1.6, 6.6 - 0.5 * k], [-0.12, 1.12, 0], 34, 0.014);

// ---------------------------------------------------------------- scenes
RLKIT.scenes.hook = {
  sfx(sc, S) { S('glass', 0.15); S('swoosh', T('left and right') - 0.1); S('tick', T('up and down') + 0.1); S('buzz', T('up and down') + 0.4); },
  gl(sc, t, lt) {
    const k = ease.out(clamp(lt / 4));
    return { cam: cam([1.9 - 0.7 * k, 1.75 - 0.15 * k, 7.6 - 1.0 * k], [-0.15, 1.12, 0], 34, 0.016), P: P(t, { head: 0.05 * Math.sin(t * 1.3) }), V: V({ raise: 0 }) };
  },
  ui(ctx, sc, t) {
    const a = project([-0.6, 2.55, -1.5]), b = project([0.6, 2.55, -1.5]);
    const t1 = T('left and right') - 0.1, k = ease.out(clamp(inv(t1, t1 + 0.5, t))), al = fade(t, t1, sc.T.end + 0.3);
    if (k > 0) {
      const y = 330, cx = W / 2;
      glowLine(ctx, [[cx, y], [cx - 230 * k, y]], 1, 7, RLKIT.accent, { head: true, alpha: al });
      glowLine(ctx, [[cx, y], [cx + 230 * k, y]], 1, 7, RLKIT.accent, { head: true, alpha: al });
      title(ctx, t, t1, sc.T.end + 0.3, 'LEFT ↔ RIGHT', cx, 250, 64, { ls: '4px' });
    }
    const t2 = T('up and down') - 0.05;
    title(ctx, t, t2, sc.T.end + 0.3, 'UP ↕ DOWN ?', W / 2, 430, 54, { col: '#ffffff' });
    void a; void b;
  },
  review: (sc) => [1.0, sc.T.end - 0.3],
};
RLKIT.scenes.twist = {
  sfx(sc, S) { S('stamp', T("doesn't flip") + 0.05); S('riser', sc.T.at + 0.1); },
  gl(sc, t, lt) {
    const k = ease.inOut(clamp(lt / 3));
    return { cam: cam([1.2 - 0.5 * k, 1.5, 6.4 - 0.4 * k], [-0.1, 1.15, 0], 34, 0.014), P: P(t, { head: 0.15 * Math.sin(lt * 2) }), V: V({ raise: 0 }) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, "HERE'S THE TWIST", W / 2, 270, 66, { ls: '4px' });
    stamp(ctx, t, T("doesn't flip") + 0.05, sc.T.end + 0.2, "IT DOESN'T", W / 2, 400, { size: 92, col: RLKIT.accent, rot: -0.05 });
  },
};
RLKIT.scenes.hand = {
  sfx(sc, S) { S('wood', sc.T.at + 0.2); S('pop', T('same side') - 0.1); S('blip', T('reflection raises')); S('tick', T('raises the hand') + 0.25); S('ding', T('same side') + 0.3); },
  gl(sc, t, lt) {
    const r = E(t, sc.T.at + 0.15, sc.T.at + 1.1), k = ease.inOut(clamp(lt / 5));
    return { cam: OVER(0.4 + 0.6 * k), P: P(t), V: V({ raise: r }) };
  },
  ui(ctx, sc, t) {
    const r = E(t, sc.T.at + 0.15, sc.T.at + 1.1);
    const h = project(handW(r)), m = project(mirW(handW(r)));
    callout(ctx, t, sc.T.at + 0.9, sc.T.end + 0.2, 'right hand', h[0] + 150, h[1] + 260, h[0] + 6, h[1] + 20, { size: 38, below: true });
    const t2 = T('same side') - 0.2;
    if (t > t2) {
      const a = fade(t, t2, sc.T.end + 0.2), k = ease.out(clamp(inv(t2, t2 + 0.6, t)));
      glowLine(ctx, [[h[0], h[1]], [m[0], m[1]]], k, 4, RLKIT.accent, { alpha: a });
      title(ctx, t, t2, sc.T.end + 0.2, 'SAME SIDE', W / 2, 300, 96, { ls: '6px', col: RLKIT.accent });
    }
  },
  review: (sc) => [sc.T.at + 1.4, sc.T.end - 0.2],
};
RLKIT.scenes.updown = {
  sfx(sc, S) { S('blip', sc.T.at + 0.2); S('ding', T('stays up') + 0.1); S('blip', T('feet stay') + 0.1); S('ding', T('stay down') + 0.1); },
  gl(sc, t, lt) {
    const k = ease.inOut(clamp(lt / 3.5));
    return { cam: cam([0.6 + 0.4 * k, 1.35, 7.4 + 0.3 * k], [-0.05, 1.05, 0], 34, 0.012), P: P(t), V: V({ raise: 1 - E(t, sc.T.at, sc.T.at + 0.8) }) };
  },
  ui(ctx, sc, t) {
    const hd = project([0, 1.95, FZ]), hm = project([0, 1.95, -FZ]), fd = project([0, 0.05, FZ]), fm = project([0, 0.05, -FZ]);
    title(ctx, t, T('stays up') - 0.15, sc.T.end + 0.2, 'HEAD: UP ✓', W / 2, 270, 70, { ls: '3px' });
    title(ctx, t, T('stay down') - 0.15, sc.T.end + 0.2, 'FEET: DOWN ✓', W / 2, 370, 70, { ls: '3px', col: RLKIT.accent });
    const a1 = fade(t, T('stays up') - 0.1, sc.T.end + 0.2), a2 = fade(t, T('stay down') - 0.1, sc.T.end + 0.2);
    const k1 = ease.out(clamp(inv(T('stays up') - 0.1, T('stays up') + 0.4, t))), k2 = ease.out(clamp(inv(T('stay down') - 0.1, T('stay down') + 0.4, t)));
    glowLine(ctx, [[hd[0], hd[1]], [hm[0], hm[1]]], k1, 4, '#ffffff', { alpha: a1 });
    glowLine(ctx, [[fd[0], fd[1] + 10], [fm[0], fm[1] + 10]], k2, 4, RLKIT.accent, { alpha: a2 });
  },
};
// side view: diagram mode, ghost reflection behind the glass
const SIDE = (k) => cam([11.5 - 0.8 * k, 1.6, 0.6 + 0.3 * k], [0, 1.05, 0], 34, 0.01);
RLKIT.scenes.front = {
  sfx(sc, S) { S('swoosh', sc.T.at + 0.1); S('stamp', T('front and back') + 0.05); S('glass', T('face the mirror')); S('pop', T('faces you') + 0.05); },
  gl(sc, t, lt) {
    const k = ease.inOut(clamp(lt / 6));
    return { cam: SIDE(k), P: P(t, { diagram: true }), V: V({ raise: 0 }, { z: FZ, s: -1, raise: 0, pane: 1 }) };
  },
  ui(ctx, sc, t) {
    stamp(ctx, t, T('front and back') + 0.05, sc.T.end + 0.2, 'FRONT ↔ BACK', W / 2, 300, { size: 84, col: RLKIT.accent, rot: -0.04 });
    const n1 = project([0, 1.64, FZ - 0.12]), n2 = project([0, 1.64, -FZ + 0.12]);
    const t1 = T('face the mirror') - 0.1, t2 = T('faces you') - 0.1;
    glowLine(ctx, [[n1[0], n1[1]], [n1[0] + (n2[0] - n1[0]) * 0.32, n1[1]]], ease.out(clamp(inv(t1, t1 + 0.5, t))), 6, '#ffffff', { head: true, alpha: fade(t, t1, sc.T.end + 0.2) });
    glowLine(ctx, [[n2[0], n2[1]], [n2[0] + (n1[0] - n2[0]) * 0.32, n2[1]]], ease.out(clamp(inv(t2, t2 + 0.5, t))), 6, '#7cc4ff', { head: true, alpha: fade(t, t2, sc.T.end + 0.2) });
    const g = project([0, 2.15, 0]);
    callout(ctx, t, sc.T.at + 0.5, sc.T.end + 0.2, 'mirror', g[0], g[1] - 70, g[0], g[1], { size: 34 });
  },
  review: (sc) => [sc.T.at + 0.8, T('faces you') + 0.4],
};
RLKIT.scenes.press = {
  sfx(sc, S) { S('riser', T('pressed') - 0.5); S('swoosh', T('pressed') + 0.1); S('glass', T('through the glass')); S('pop', T('inside out') + 0.05); },
  gl(sc, t, lt) {
    const s = 1 - 2 * E(t, T('pressed') - 0.1, T('inside out') + 0.1);
    const k = ease.inOut(clamp(lt / 5));
    return { cam: cam([7.8 - 0.5 * k, 2.1, 5.2 - 0.6 * k], [0, 1.0, 0], 34, 0.012), P: P(t, { diagram: true }), V: V({ raise: 1 }, { z: FZ, s: s > 0 ? Math.max(s, 0.04) : Math.min(s, -0.04), raise: 1, pane: 1 }) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, T('pressed') - 0.1, sc.T.end + 0.2, 'PRESSED THROUGH', W / 2, 270, 74, { ls: '4px' });
    stamp(ctx, t, T('inside out') + 0.05, sc.T.end + 0.2, 'INSIDE OUT', W / 2, 400, { size: 84, col: '#7cc4ff', rot: -0.05 });
  },
  review: (sc) => [T('pressed') + 0.3, T('through the glass') + 0.2, sc.T.end - 0.2],
};
RLKIT.scenes.why = {
  sfx(sc, S) { S('wood', T('turning around') - 0.3); S('swoosh', T('turning around')); S('buzz', T('stand there') + 0.1); },
  gl(sc, t, lt) {
    const yaw = Math.PI - Math.PI * E(t, T('turning around') - 0.2, T('stand there') + 0.1);
    const k = ease.inOut(clamp(lt / 6));
    return { cam: cam([5.0 - 1.6 * k, 2.0, 7.4 - 0.4 * k], [0, 1.05, -0.3], 34, 0.012), P: P(t, { diagram: true }),
      V: V({ raise: 1 }, { z: -FZ, s: 1, yaw, raise: 1, orange: true, pane: 0.5 }) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, 'WHAT WE IMAGINE', W / 2, 270, 70, { ls: '4px', col: '#ffb347' });
    const yaw = Math.PI - Math.PI * E(t, T('turning around') - 0.2, T('stand there') + 0.1);
    const hx = -0.205 - 0.1, hp = [-Math.cos(yaw) * hx, 2.02, -FZ + Math.sin(yaw) * hx];
    const h = project(hp);
    callout(ctx, t, T('stand there') + 0.1, sc.T.end + 0.2, 'hand swaps sides', h[0], h[1] - 150, h[0], h[1] - 20, { size: 36 });
  },
  review: (sc) => [sc.T.at + 0.8, sc.T.end - 0.3],
};
RLKIT.scenes.outro = {
  sfx(sc, S) { S('glass', sc.T.at + 0.2); S('stamp', T('front to back') + 0.05); },
  gl(sc, t, lt) {
    const k = ease.out(clamp(lt / 5));
    return { cam: cam([1.0 + 0.8 * k, 1.6 + 0.1 * k, 6.2 + 1.2 * k], [-0.1, 1.12, 0], 34, 0.014), P: P(t, { head: 0.08 * Math.sin(t) }), V: V({ raise: 1 }) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.15, DURATION + 1, 'NOT LEFT-RIGHT', W / 2, 270, 80, { ls: '4px' });
    stamp(ctx, t, T('front to back') + 0.05, DURATION + 1, 'FRONT ↔ BACK', W / 2, 400, { size: 84, col: RLKIT.accent, rot: -0.04 });
  },
};

// dark scrim behind the top titles (the warm wall is bright)
RLKIT.under = (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 560);
  const b = ctx.createLinearGradient(0, H * 0.7, 0, H); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = b; ctx.fillRect(0, H * 0.7, W, H * 0.3);
};
