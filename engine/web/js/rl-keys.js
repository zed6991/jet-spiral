// Real kit: "Why Shift 5 Times Opens Sticky Keys" (shorts/sticky-keys). A photoreal keyboard that morphs from black RGB gamer to
// beige 1980s, a Shift key that stays down, a wooden finger and a mouth-stick pressing keys. Key legends are 2D, pinned via project().
'use strict';
RLKIT.accent = '#7cf7c4';
RLKIT.spp = 12;
RLKIT.look = { bloom: 0.42, vig: 0.3, grain: 0.016, sat: 1.05 };
RLKIT.glsl = `
#define MAXT 40.0
#define STEPS 200
// uP: 0 time, 1 retro 0..1, 2 shift press, 3 sticky glow, 4 pointer on, 5 pointer type(0 finger,1 stick), 6 ctrl press, 7 alt press, 8 warm glow, 9 rgb level
// uV[0].xyz pointer tip
const int NLIGHT = 2;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  if (i == 0){ L = normalize(vec3(-0.45, 0.82, 0.4)); col = mix(vec3(2.3, 2.4, 2.7), vec3(3.0, 2.7, 2.2), uP[1]); dist = 30.0; soft = 9.0; }
  else { L = normalize(vec3(0.7, 0.3, 0.5)); col = vec3(0.7, 0.8, 1.1); dist = 30.0; soft = 9.0; }
}
vec3 ambient(vec3 n){ return mix(vec3(0.05), vec3(0.17, 0.17, 0.19), 0.5 + 0.5*n.y); }
float box2(vec2 q, vec2 b, float s){ vec2 d = abs(q) - b; return 1.0 - smoothstep(-s, s, max(d.x, d.y)); }
float softbox(vec3 d, vec3 c, vec2 size, float s){
  float k = dot(d, c); if (k <= 0.0) return 0.0;
  vec3 r = normalize(cross(abs(c.y) > 0.9 ? vec3(0.0,0.0,1.0) : vec3(0.0,1.0,0.0), c)); vec3 u = cross(c, r);
  return box2(vec2(dot(d, r), dot(d, u))/k, size, s);
}
vec3 env(vec3 d){
  vec3 c = mix(vec3(0.012, 0.013, 0.02), vec3(0.05, 0.05, 0.07), smoothstep(-0.2, 0.9, d.y));
  if (BOUNCE == 1) c += vec3(6.0, 6.0, 6.4)*softbox(d, normalize(vec3(-0.45, 0.82, 0.4)), vec2(0.7, 0.4), 0.1) + vec3(1.2, 1.6, 2.4)*softbox(d, normalize(vec3(0.9, 0.3, 0.2)), vec2(0.2, 0.7), 0.05);
  return c;
}
// keys on a 1-unit pitch; rows z = -2..2, columns x = -7..7.  Row 1 (z=1): left shift is 2.25 wide at x -6.1 ; row 2 (z=2): ctrl/alt
const float CAP = 0.5;
float keycap(vec3 q, vec2 hs){
  float b = q.y/0.42; vec2 s = hs*(1.0 - 0.13*clamp(b + 0.5, 0.0, 1.0));
  vec2 a = abs(q.xz) - s + 0.09;
  float d = max(length(max(a, 0.0)) + min(max(a.x, a.y), 0.0) - 0.09, abs(q.y) - 0.21);
  return d - 0.022;
}
float pressAt(float cx, float cz){
  if (cz > 0.5 && cz < 1.5 && cx < -4.0) return uP[2];
  if (cz > 1.5 && cx < -5.5) return uP[6];
  if (cz > 1.5 && cx < -3.5) return uP[7];
  return 0.0;
}
float keys(vec3 p, out vec3 cid){
  float best = 1e5; cid = vec3(0.0);
  float cz0 = clamp(floor(p.z + 0.5), -2.0, 2.0);
  for (float jz = -1.0; jz <= 1.0; jz += 1.0){
    float cz = clamp(cz0 + jz, -2.0, 2.0);
    float off = cz < -0.5 ? 0.0 : cz < 0.5 ? 0.25 : cz < 1.5 ? 0.0 : 0.0;
    if (cz > 0.5 && cz < 1.5 && p.x < -3.8){        // wide left shift
      vec3 q = p - vec3(-5.1, 0.32 - 0.13*uP[2], cz); float d = keycap(q, vec2(1.33, 0.46));
      if (d < best){ best = d; cid = vec3(-5.1, cz, 1.0); }
    }
    float x = clamp(floor(p.x - off + 0.5), -7.0, 7.0);
    for (float jx = -1.0; jx <= 1.0; jx += 1.0){
      float cx = clamp(x + jx, -7.0, 7.0); if (cz > 0.5 && cz < 1.5 && cx < -3.5) continue;
      float pr = pressAt(cx, cz);
      vec3 q = p - vec3(cx + off, 0.32 - 0.13*pr, cz);
      float d = keycap(q, vec2(0.46));
      if (d < best){ best = d; cid = vec3(cx, cz, 0.0); }
    }
  }
  return best;
}
float seg(vec3 q, vec3 a, vec3 b, float r0, float r1){ vec3 pa = q - a, ba = b - a; float h = clamp(dot(pa, ba)/dot(ba, ba), 0.0, 1.0); return length(pa - ba*h) - mix(r0, r1, h); }
float pointer(vec3 p, out float pt){
  pt = 5.0; if (uP[4] <= 0.0) return 1e5;
  vec3 tip = uV[0].xyz;
  if (uP[5] < 0.5){  // a finger: three wooden segments with knuckles
    vec3 a = tip + vec3(0.0, 0.3, 0.0), b = a + vec3(0.25, 1.05, 0.5), c = b + vec3(0.6, 1.0, 0.85);
    float d = seg(p, tip + vec3(0.0, 0.2, 0.0), a + vec3(0.1, 0.5, 0.2), 0.2, 0.23);
    d = smin(d, seg(p, a + vec3(0.1, 0.5, 0.2), b + vec3(0.15, 0.3, 0.2), 0.23, 0.25), 0.05);
    d = smin(d, seg(p, b + vec3(0.15, 0.3, 0.2), c + vec3(3.5, 4.0, 4.0), 0.25, 0.34), 0.05);
    return d;
  }
  float d = seg(p, tip + vec3(0.0, 0.18, 0.0), tip + vec3(1.0, 5.2, 4.2), 0.085, 0.12);  // mouth stick
  float r = seg(p, tip + vec3(0.0, 0.03, 0.0), tip + vec3(0.0, 0.2, 0.0), 0.09, 0.07); if (r < d){ d = r; pt = 6.0; }
  return d;
}
vec2 map(vec3 p){
  vec2 r = vec2(p.y + 0.02, 1.0);
  float tray = sdBox(p - vec3(0.0, 0.1, 0.0), vec3(8.25, 0.12, 2.9)) - 0.07;
  tray = max(tray, -sdBox(p - vec3(0.0, 0.3, 0.0), vec3(8.0, 0.14, 2.65)));
  r = opU(r, vec2(tray, 2.0));
  vec3 c; float k = keys(p, c); r = opU(r, vec2(k, 3.0));
  float pt, pd = pointer(p, pt); r = opU(r, vec2(pd, pt));
  return r;
}
vec3 rgb(float x){ return 0.5 + 0.5*cos(TAU*(x + vec3(0.0, 0.33, 0.67))); }
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat(); float retro = uP[1];
  if (id < 1.5){ m.alb = mix(vec3(0.03, 0.032, 0.04), vec3(0.075, 0.062, 0.05), retro); m.rough = 0.3; }
  else if (id < 2.5){
    m.alb = mix(vec3(0.03), vec3(0.72, 0.67, 0.56), retro); m.rough = mix(0.3, 0.55, retro);
    if (p.y < 0.26) { m.emit = rgb(p.x*0.06 - uP[0]*0.25)*(1.0 - retro)*uP[9]*1.5; }
  } else if (id < 3.5){
    vec3 c; keys(p, c); bool shift = c.z > 0.5;
    float grey = fract(c.x*0.37 + c.y*0.61) > 0.72 ? 1.0 : 0.0;
    m.alb = mix(vec3(0.05, 0.05, 0.06), mix(vec3(0.76, 0.72, 0.62), vec3(0.48, 0.45, 0.4), grey), retro); m.rough = mix(0.34, 0.5, retro); m.spec = 0.8;
    float side = smoothstep(0.32, 0.24, p.y);
    m.emit = rgb(p.x*0.06 - uP[0]*0.25)*side*(1.0 - retro)*uP[9]*0.9;
    if (shift){ m.emit += vec3(0.25, 1.0, 0.72)*uP[3]*1.6*(0.8 + 0.2*sin(uP[0]*3.0)) + vec3(1.0, 0.72, 0.4)*uP[8]*2.0; }
  } else if (id < 5.5){
    m.alb = vec3(0.7, 0.5, 0.31)*(0.85 + 0.2*fbm3(p*vec3(4.0, 22.0, 4.0), 3)); m.rough = 0.42; m.sss = 0.2; m.sssCol = vec3(1.0, 0.7, 0.4);
  } else { m.alb = vec3(0.12); m.rough = 0.7; }
  return m;
}
`;
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const MINT = RLKIT.accent, RED = '#ff6b6b', WARM = '#ffc27a';
function cam(pos, tgt, fov = 34, aper = 0.012) { return { pos, tgt, fov, aper, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const P = (o = {}, t = 0) => [t, o.retro ?? 0, o.shift ?? 0, o.sticky ?? 0, o.ptr ?? 0, o.kind ?? 0, o.ctrl ?? 0, o.alt ?? 0, o.warm ?? 0, o.rgb ?? 1];
const V1 = (q) => { const v = []; for (let i = 0; i < 16; i++) v[i] = [0, 0, 0, 0]; if (q) v[0] = [q[0], q[1], q[2], 0]; return v; };
const SHIFT = [-5.1, 0.55, 1];
const tap = (t, c, d = 0.09) => { const x = (t - c) / d; return x < 0 || x > 2 ? 0 : x < 1 ? x : 2 - x; };
const taps = (t, t0, n, gap) => { let v = 0; for (let i = 0; i < n; i++) v = Math.max(v, tap(t, t0 + i * gap)); return v; };
function legend(ctx, p, s, size, a = 1, col) { const q = project(p); ctx.save(); ctx.globalAlpha *= a; font(ctx, size, 700); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = col; ctx.fillText(s, q[0], q[1]); ctx.restore(); }
function dialog(ctx, t, t0, t1) { const a = fade(t, t0, t1, 0.18); if (a <= 0) return; const k = 0.8 + 0.2 * ease.out(clamp(inv(t0, t0 + 0.25, t)));
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(W / 2, 640); ctx.scale(k, k); card(ctx, 0, 0, 900, 380, 1, { fill: 'rgba(240,241,245,0.97)', stroke: 'rgba(0,0,0,0.3)', r: 14 });
  shadowText(ctx, 'Sticky Keys', -410, -130, 52, '#111', { align: 'left', weight: 800 }); ctx.shadowBlur = 0;
  ctx.fillStyle = '#333'; font(ctx, 38, 600); ctx.textAlign = 'left'; ctx.fillText('Turn on Sticky Keys?', -410, -50); ctx.fillText('You pressed Shift five times.', -410, 5);
  [['Yes', -60], ['No', 240]].forEach(([s, x]) => { ctx.fillStyle = s === 'Yes' ? '#2b6cdf' : '#d7d9df'; ctx.beginPath(); ctx.roundRect(x - 130, 80, 260, 76, 10); ctx.fill(); ctx.fillStyle = s === 'Yes' ? '#fff' : '#111'; ctx.textAlign = 'center'; font(ctx, 38, 700); ctx.fillText(s, x, 130); }); ctx.restore(); }

RLKIT.under = (ctx) => { const b = ctx.createLinearGradient(0, 1380, 0, 1680); b.addColorStop(0, 'rgba(8,8,12,0)'); b.addColorStop(0.5, 'rgba(8,8,12,0.68)'); b.addColorStop(1, 'rgba(8,8,12,0)'); ctx.fillStyle = b; ctx.fillRect(0, 1380, W, 300); };
RLKIT.scenes.hook = {
  sfx(sc, S) { for (let i = 0; i < 5; i++) S('blip', T('shift') + i * 0.22); S('buzz', T('pops')); S('stamp', T('hates')); },
  gl(sc, t, lt) { const s = taps(t, T('shift'), 5, 0.22);
    return { id: 0, cam: cam([-5.0 + 0.6 * lt / 3, 6.8, 9.6], [-4.6, 1.5, 0.4], 34), P: P({ shift: s }, t) }; },
  ui(ctx, sc, t) { legend(ctx, [-5.6, 0.52, 1], '⇧ Shift', 42, 1, '#d9dbe3');
    const n = clamp(Math.floor((t - T('shift') + 0.15) / 0.22) + 1, 0, 5), a = fade(t, T('shift') - 0.1, T('pops'), 0.1);
    if (t > T('shift') - 0.1 && t < T('pops')) title(ctx, t, T('shift') - 0.1, T('pops'), `${n}×`, W / 2, 400, 200, { col: MINT, d: 0.1 });
    dialog(ctx, t, T('pops') - 0.05, sc.T.end + 0.3);
    title(ctx, t, T('hates') - 0.1, sc.T.end + 0.3, 'EVERY GAMER HATES IT', W / 2, 270, 74, { col: RED, ls: '2px', maxW: 1000 }); },
};
RLKIT.scenes.never = {
  sfx(sc, S) { S('stamp', T('gamers.')); },
  gl(sc, t, lt) { return { id: 0, cam: cam([3.5 - 0.4 * lt, 2.2, 8.2], [1.5, 1.4, 0], 32), P: P({}, t) }; },
  ui(ctx, sc, t) { stamp(ctx, t, T('never') - 0.05, sc.T.end + 0.3, 'NOT FOR GAMERS', W / 2, 320, { size: 92, col: MINT }); },
};
RLKIT.scenes.eighties = {
  sfx(sc, S) { S('whoosh', sc.T.at + 0.1); S('ding', T('problem')); S('blip', T('two keys')); S('blip', T('two keys') + 0.15); },
  gl(sc, t, lt) { const r = E(t, sc.T.at, sc.T.at + 1.0), h = E(t, T('two keys') - 0.1, T('two keys') + 0.1);
    return { id: 0, cam: cam([-5.2, 8.0, 9.6], [-5.0, 1.8, 0.8], 34), P: P({ retro: r, ctrl: h, alt: h, rgb: 1 - r }, t) }; },
  ui(ctx, sc, t) { legend(ctx, [-5.9, 0.5, 2], 'Ctrl', 34, 1, '#3a342a'); legend(ctx, [-5, 0.5, 2], 'Alt', 34, 1, '#3a342a'); legend(ctx, [-5.6, 0.52, 1], '⇧ Shift', 36, 1, '#3a342a');
    title(ctx, t, sc.T.at + 0.1, T('Lots') - 0.05, '1980s', W / 2, 340, 180, { ls: '4px', col: WARM });
    title(ctx, t, T('Lots') - 0.1, sc.T.end + 0.3, 'HOLD 2 KEYS AT ONCE', W / 2, 310, 76, { ls: '2px', maxW: 1000 });
    title(ctx, t, T('Easy') - 0.1, sc.T.end + 0.3, 'easy with two hands', W / 2, 415, 56, { weight: 600, col: WARM }); },
};
RLKIT.scenes.finger = {
  sfx(sc, S) { S('stamp', T('one finger')); S('whoosh', T('stick') - 0.2); S('blip', T('mouth')); },
  gl(sc, t, lt) { const stick = t >= T('Or you') - 0.05 ? 1 : 0;
    const hop = 0.4 * Math.abs(Math.sin(lt * 3.2)), tip = stick ? [-3.9 + lt * 0.2, 0.62 + hop, 0.05] : [-4.4, 0.62 + hop, 0.05];
    return { id: 0, cam: cam([-3.6, 5.8, 9.2], [-4.4, 1.6, 0.8], 33), P: P({ retro: 1, ptr: 1, kind: stick, rgb: 0 }, t), V: V1(tip) }; },
  ui(ctx, sc, t) { title(ctx, t, T('one finger') - 0.3, T('Or you') - 0.05, 'ONE FINGER?', W / 2, 300, 118, { ls: '3px', col: WARM, maxW: 1000 });
    title(ctx, t, T('Or you') - 0.1, sc.T.end + 0.3, 'A MOUTH STICK?', W / 2, 300, 104, { ls: '3px', col: WARM, maxW: 1000 }); },
};
RLKIT.scenes.team = {
  sfx(sc, S) { S('blip', T('small team')); S('ding', T('Wisconsin')); S('stamp', T('called')); },
  gl(sc, t, lt) { return { id: 0, cam: cam([-1 + 0.3 * lt, 3.4, 9.5], [0, 1.0, 0], 34), P: P({ retro: 1, rgb: 0 }, t) }; },
  ui(ctx, sc, t) { title(ctx, t, sc.T.at + 0.2, sc.T.end + 0.3, 'UNIVERSITY OF WISCONSIN', W / 2, 270, 62, { ls: '3px', maxW: 1000 });
    title(ctx, t, T('tiny') - 0.1, sc.T.end + 0.3, 'c. 1985–86', W / 2, 365, 54, { weight: 600, col: WARM });
    const a = fade(t, T('One Finger') - 0.1, sc.T.end + 0.3); if (a > 0) { card(ctx, W / 2, 1180, 820, 180, a, { fill: 'rgba(8,16,8,0.9)', stroke: 'rgba(124,247,196,0.7)', r: 8 });
      ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = MINT; font(ctx, 72, 600, 'Menlo'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s = 'C:\\> 1-FINGER'; ctx.fillText(s.slice(0, Math.ceil(clamp((t - T('One Finger')) * 10) * s.length)), W / 2, 1180); ctx.restore(); } },
};
RLKIT.scenes.held = {
  sfx(sc, S) { S('blip', T('let go')); S('ding', T('still held')); },
  gl(sc, t, lt) { const dn = E(t, sc.T.at + 0.1, sc.T.at + 0.35), up = E(t, T('let go') - 0.1, T('let go') + 0.1), tipY = 0.5 - 0.13 * dn + 9.0 * up;
    return { id: 0, cam: cam([-3.5, 5.8, 9.2], [-4.6, 1.5, 1.0], 32), P: P({ retro: 1, rgb: 0, shift: dn, sticky: E(t, T('let go'), T('still held')), ptr: 1 }, t), V: V1([-4.8, tipY, 1]) }; },
  ui(ctx, sc, t) { legend(ctx, [-5.2, 0.42, 1], '⇧ Shift', 40, 1, '#3a342a');
    title(ctx, t, T('let go') - 0.1, sc.T.end + 0.3, 'LET GO', W / 2, 270, 96, { ls: '3px' });
    title(ctx, t, T('still held') - 0.1, sc.T.end + 0.3, 'STAYS DOWN', W / 2, 395, 112, { ls: '3px', col: MINT }); },
};
RLKIT.scenes.five = {
  sfx(sc, S) { S('ding', sc.T.at + 0.15); for (let i = 0; i < 5; i++) S('blip', T('five times') + i * 0.17 - 0.45); S('stamp', T("That's Sticky")); },
  gl(sc, t, lt) { const r = 1 - E(t, T("That's Sticky") - 0.4, T("That's Sticky") + 0.4), s = taps(t, T('five times') - 0.45, 5, 0.17);
    return { id: 0, cam: cam([-3.8, 5.9, 9.4], [-4.5, 1.5, 0.8], 33), P: P({ retro: r, rgb: 1 - r, shift: s, sticky: t > T("That's Sticky") ? 1 : 0 }, t) }; },
  ui(ctx, sc, t) { legend(ctx, [-5.2, 0.5, 1], '⇧ Shift', 40, 1, t > T("That's Sticky") ? '#d9dbe3' : '#3a342a');
    title(ctx, t, sc.T.at + 0.1, T("That's Sticky") - 0.05, 'THE SWITCH', W / 2, 270, 86, { ls: '4px' });
    title(ctx, t, T('Shift, five') - 0.1, T("That's Sticky") - 0.05, 'SHIFT × 5', W / 2, 395, 120, { ls: '3px', col: MINT });
    stamp(ctx, t, T("That's Sticky") - 0.05, sc.T.end + 0.3, 'STICKY KEYS', W / 2, 340, { size: 104, col: MINT }); },
};
RLKIT.scenes.outro = {
  sfx(sc, S) { S('blip', T('annoying')); S('riser', T('someone') - 0.5); S('stamp', T('way in')); },
  gl(sc, t, lt) { const k = ease.out(clamp(lt / 6)), w = E(t, T('someone') - 0.2, T('way in') + 0.1);
    return { id: 0, cam: cam([-5.1 + 1.0 * (1 - k), 3.2 + 3.5 * k, 5.6 + 4.2 * k], [-5.1, 1.0, 1.0], 32, 0.012), P: P({ rgb: 0.25 * (1 - w), sticky: 0.3 * (1 - w), warm: w }, t) }; },
  ui(ctx, sc, t) { legend(ctx, [-5.6, 0.52, 1], '⇧ Shift', 42, 1, t > T('someone') ? '#4a3517' : '#d9dbe3'); title(ctx, t, sc.T.at + 0.15, T('someone') - 0.05, 'ANNOYING FOR YOU', W / 2, 280, 84, { ls: '3px', maxW: 1000 });
    title(ctx, t, T('someone') - 0.1, DURATION + 1, 'FOR SOMEONE ELSE', W / 2, 280, 84, { ls: '3px', maxW: 1000, col: WARM });
    stamp(ctx, t, T('way in'), DURATION + 1, "IT'S THE WAY IN", W / 2, 420, { size: 96, col: WARM, rot: -0.04 }); },
};
