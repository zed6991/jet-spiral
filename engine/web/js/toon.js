// "Toon" style: a re-engineering of the cartoon-history comedy look (OverSimplified family). Rules:
// flat fills + thick dark outlines, dot-eyed characters with expressive brows, held poses with tiny wobbles
// (limited animation), HARD CUTS between shots (no transitions), punch-in zooms on punchlines, deadpan cutaways,
// real map shapes drawn as cartoon props, bold meme captions.
'use strict';

const TC = {
  ink: '#1e1a1f', sky: '#8fd3ff', sky2: '#d9f2ff', sand: '#f1c27d', red: '#e1503b', dirt: '#d9793d', dirt2: '#c4622b',
  wheat: '#f2c94c', wheat2: '#d9a82e', khaki: '#b59a5b', khakiS: '#8d7640', skin: '#ffd1a8', emuB: '#5d4b40', emuB2: '#463830',
  emuNeck: '#8fb3cc', white: '#ffffff', paper: '#f5e6c4', green: '#6fbf5b', flag: '#1f3b8a',
};
const GEOT = { aus: [] };

window.loadStyleAssets = async () => {  // Australia outline (Natural Earth 1:110m) for the cartoon map
  const topo = await (await fetch('assets/geo/countries-110m.json')).json();
  const [sx, sy] = topo.transform.scale, [tx, ty] = topo.transform.translate;
  const arcs = topo.arcs.map((a) => { let x = 0, y = 0; return a.map(([dx, dy]) => { x += dx; y += dy; return [x * sx + tx, y * sy + ty]; }); });
  const ring = (idx) => idx.flatMap((i, k) => { const a = i >= 0 ? arcs[i] : arcs[~i].slice().reverse(); return k ? a.slice(1) : a; });
  const g = topo.objects.countries.geometries.find((c) => c.properties?.name === 'Australia');
  const polys = g.type === 'Polygon' ? [g.arcs] : g.arcs;
  GEOT.aus = polys.map((p) => ring(p[0]));
};

// ---------- drawing kit ----------

function ink(ctx, w = 7) { ctx.lineWidth = w; ctx.strokeStyle = TC.ink; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; }
function blob(ctx, fill, w = 7) { ctx.fillStyle = fill; ctx.fill(); ink(ctx, w); ctx.stroke(); }
function ell(ctx, x, y, rx, ry, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU); }
const wob = (t, seed, amt = 1) => Math.sin(t * 7 + seed) * amt;  // held-pose wiggle

function eyes(ctx, x, y, r, t, seed, o = {}) {  // dot eyes + brows
  const blink = ((t + hash(seed) * 4) % 3.3) < 0.1;
  for (const s of [-1, 1]) {
    ctx.fillStyle = TC.ink;
    if (blink) { ink(ctx, 5); ctx.beginPath(); ctx.moveTo(x + s * r - 8, y); ctx.lineTo(x + s * r + 8, y); ctx.stroke(); }
    else { ctx.beginPath(); ctx.arc(x + s * r, y, 7, 0, TAU); ctx.fill(); }
    if (o.brow !== undefined) { ink(ctx, 6); ctx.beginPath(); ctx.moveTo(x + s * r - 12, y - 20 - s * o.brow * 8); ctx.lineTo(x + s * r + 12, y - 20 + s * o.brow * 8); ctx.stroke(); }
  }
}

// emu facing right; o: { run: phase|null, flip, hat, stare, medal }
function emu(ctx, x, y, s, t, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * (o.flip ? -1 : 1), s);
  const run = o.run, legA = run === undefined || run === null ? 0.12 : Math.sin(run) * 0.7;
  const bob = run !== undefined && run !== null ? Math.abs(Math.sin(run)) * -18 : wob(t, o.seed || 0, 2);
  ctx.translate(0, bob);
  ink(ctx, 7);
  for (const [k, a] of [[-1, legA], [1, -legA]]) {  // legs
    ctx.save(); ctx.translate(k * 25, -150); ctx.rotate(a);
    ctx.strokeStyle = TC.ink; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(8, 75); ctx.lineTo(-4, 150); ctx.stroke();
    ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-4, 150); ctx.lineTo(30, 152); ctx.moveTo(-4, 150); ctx.lineTo(-22, 156); ctx.stroke();
    ctx.restore();
  }
  // shaggy body
  ctx.beginPath();
  for (let i = 0; i <= 28; i++) {
    const a = (i / 28) * TAU, r = (i % 2 ? 1 : 1.1);
    ctx.lineTo(Math.cos(a) * 120 * r, -220 + Math.sin(a) * 80 * r);
  }
  ctx.closePath(); blob(ctx, TC.emuB);
  ctx.fillStyle = TC.emuB2; ell(ctx, -30, -205, 70, 35, 0.2); ctx.fill();
  // neck + head
  ctx.beginPath(); ctx.moveTo(60, -260); ctx.bezierCurveTo(95, -320, 70, -400, 95, -470); ctx.lineTo(125, -470); ctx.bezierCurveTo(110, -400, 130, -320, 100, -245); ctx.closePath();
  blob(ctx, TC.emuNeck);
  ell(ctx, 115, -485, 40, 32); blob(ctx, TC.emuB);
  ctx.beginPath(); ctx.moveTo(145, -498); ctx.lineTo(205, -480); ctx.lineTo(145, -468); ctx.closePath(); blob(ctx, '#3a2f29', 5);  // beak
  ctx.fillStyle = TC.white; ell(ctx, 122, -492, 16, 16); ctx.fill(); ink(ctx, 4); ctx.stroke();
  const blink = ((t + hash(o.seed || 1) * 4) % 2.7) < 0.1;
  ctx.fillStyle = TC.ink; if (!blink) { ctx.beginPath(); ctx.arc(o.stare ? 122 : 127, -492, 7, 0, TAU); ctx.fill(); }
  if (o.hat) {  // captured slouch hat
    ctx.save(); ctx.translate(112, -520); ctx.rotate(-0.12);
    ell(ctx, 0, 0, 70, 16); blob(ctx, TC.khaki, 5); ctx.beginPath(); ctx.roundRect(-38, -44, 76, 46, 18); blob(ctx, TC.khaki, 5);
    ctx.fillStyle = '#6b5a33'; ctx.fillRect(-38, -12, 76, 10); ctx.restore();
  }
  if (o.medal) {
    ink(ctx, 5); ctx.beginPath(); ctx.moveTo(80, -300); ctx.lineTo(100, -250); ctx.lineTo(120, -300); ctx.stroke();
    ctx.beginPath(); ctx.arc(100, -238, 20, 0, TAU); blob(ctx, '#ffd23f', 5);
  }
  ctx.restore();
}

// Australian digger in a slouch hat; o: { mood: 'proud'|'sad'|'shock', arm, flag }
function soldier(ctx, x, y, s, t, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * (o.flip ? -1 : 1), s);
  const step = o.walk === undefined ? 0 : Math.sin(o.walk) * 0.35;
  ctx.translate(0, o.walk === undefined ? wob(t, o.seed || 2, 1.5) : -Math.abs(Math.sin(o.walk)) * 8);
  ink(ctx, 7);
  for (const [k, a] of [[-1, step], [1, -step]]) { ctx.save(); ctx.translate(k * 26, -150); ctx.rotate(a); ctx.beginPath(); ctx.roundRect(-18, 0, 36, 150, 14); blob(ctx, TC.khakiS); ctx.restore(); }
  ctx.beginPath(); ctx.roundRect(-70, -330, 140, 190, 30); blob(ctx, TC.khaki);  // tunic
  ctx.fillStyle = '#6b5a33'; ctx.fillRect(-68, -200, 136, 16);
  const arm = o.arm ?? 0;
  ctx.save(); ctx.translate(70, -310); ctx.rotate(-0.3 + arm); ctx.beginPath(); ctx.roundRect(-16, 0, 32, 140, 14); blob(ctx, TC.khaki); ctx.restore();
  ctx.save(); ctx.translate(-70, -310); ctx.rotate(0.3); ctx.beginPath(); ctx.roundRect(-16, 0, 32, 140, 14); blob(ctx, TC.khaki); ctx.restore();
  if (o.flag) {  // white flag on a stick, held up
    ctx.save(); ctx.translate(70, -310); ctx.rotate(-0.3 + arm); ink(ctx, 7); ctx.beginPath(); ctx.moveTo(0, 140); ctx.lineTo(0, -120); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -120); ctx.quadraticCurveTo(60, -130 + wob(t, 3, 8), 110, -110); ctx.lineTo(110, -50); ctx.quadraticCurveTo(60, -70 + wob(t, 5, 8), 0, -60); ctx.closePath(); blob(ctx, TC.white, 5); ctx.restore();
  }
  ctx.beginPath(); ctx.arc(0, -400, 72, 0, TAU); blob(ctx, TC.skin);  // head
  const mood = o.mood || 'proud';
  eyes(ctx, 0, -400, 26, t, o.seed || 2, { brow: mood === 'sad' ? -1 : mood === 'shock' ? -0.3 : 0.6 });
  ink(ctx, 6); ctx.beginPath();
  if (mood === 'sad') ctx.arc(0, -350, 18, 1.15 * Math.PI, 1.85 * Math.PI);
  else if (mood === 'shock') { ctx.ellipse(0, -358, 12, 16, 0, 0, TAU); }
  else ctx.arc(0, -372, 20, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();
  if (mood === 'shock') { ctx.fillStyle = '#7fd0ff'; ctx.beginPath(); ctx.moveTo(58, -440); ctx.quadraticCurveTo(72, -410, 58, -400); ctx.quadraticCurveTo(44, -410, 58, -440); ctx.fill(); ink(ctx, 4); ctx.stroke(); }
  // slouch hat, left brim pinned up
  ctx.beginPath(); ctx.moveTo(-105, -445); ctx.quadraticCurveTo(0, -470, 110, -445); ctx.quadraticCurveTo(0, -425, -105, -445); blob(ctx, TC.khaki, 6);
  ctx.beginPath(); ctx.roundRect(-55, -520, 110, 80, 30); blob(ctx, TC.khaki, 6);
  ctx.fillStyle = '#6b5a33'; ctx.fillRect(-55, -468, 110, 14);
  ctx.beginPath(); ctx.moveTo(-60, -455); ctx.quadraticCurveTo(-95, -500, -80, -540); ctx.lineTo(-58, -470); blob(ctx, TC.khaki, 6);
  ctx.restore();
}

function lewisGun(ctx, x, y, s, t, o = {}) {  // the famous finned-barrel machine gun
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(o.rot || 0);
  ctx.beginPath(); ctx.roundRect(-40, -22, 300, 44, 18); blob(ctx, '#5a5f55');
  for (let i = 0; i < 8; i++) { ink(ctx, 4); ctx.beginPath(); ctx.moveTo(-10 + i * 34, -22); ctx.lineTo(-10 + i * 34, 22); ctx.stroke(); }
  ctx.beginPath(); ctx.roundRect(255, -9, 90, 18, 6); blob(ctx, '#3d403a');
  ctx.beginPath(); ctx.ellipse(-60, -40, 70, 18, 0, 0, TAU); blob(ctx, '#3d403a');  // drum mag
  ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(-170, 30); ctx.lineTo(-170, -5); ctx.lineTo(-40, -22); blob(ctx, '#8b5a2b');  // stock
  if (o.fire) {  // muzzle flash
    const f = (Math.floor(t * 20) % 2) ? 1 : 0.6;
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, r = (i % 2 ? 40 : 90) * f; ctx.lineTo(360 + Math.cos(a) * r, Math.sin(a) * r * 0.7); } ctx.closePath(); blob(ctx, '#ffd23f', 5);
  }
  if (o.smoke) for (let i = 0; i < 4; i++) { ctx.fillStyle = `rgba(200,200,200,${0.8 - i * 0.18})`; ell(ctx, 370 + i * 26, -20 - i * 30 - o.smoke * 40, 26 + i * 8, 22 + i * 6); ctx.fill(); }
  ctx.restore();
}

function truck(ctx, x, y, s, t, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const bump = Math.abs(Math.sin(t * 14)) * -4;
  ctx.translate(0, bump);
  ctx.beginPath(); ctx.roundRect(-330, -170, 420, 110, 12); blob(ctx, '#6f7d4f');  // bed
  ctx.beginPath(); ctx.roundRect(90, -250, 170, 190, 22); blob(ctx, '#7c8a57');  // cab
  ctx.fillStyle = TC.sky2; ctx.beginPath(); ctx.roundRect(140, -230, 90, 70, 10); ctx.fill(); ink(ctx, 5); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(255, -150, 60, 90, 10); blob(ctx, '#7c8a57');
  for (const wx of [-230, 200]) { ctx.save(); ctx.translate(wx, -40 - bump); ctx.rotate(t * 8); ctx.beginPath(); ctx.arc(0, 0, 58, 0, TAU); blob(ctx, '#2f2f2f'); ctx.beginPath(); ctx.arc(0, 0, 22, 0, TAU); blob(ctx, '#bbb', 5); ink(ctx, 5); ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(22, 0); ctx.stroke(); ctx.restore(); }
  ctx.restore();
}

function outback(ctx, t, o = {}) {  // flat sky, sun, layered ground
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.6);
  g.addColorStop(0, o.sky || TC.sky); g.addColorStop(1, o.sky2 || TC.sky2);
  ctx.fillStyle = g; ctx.fillRect(-100, -100, W + 200, H + 200);
  ctx.beginPath(); ctx.arc(830, 330, 90, 0, TAU); blob(ctx, '#ffe066', 6);
  for (let i = 0; i < 3; i++) {  // clouds drift
    const cx = ((180 + i * 380 + t * 20) % (W + 300)) - 150, cy = 200 + i * 90;
    ctx.beginPath(); ctx.ellipse(cx, cy, 90, 38, 0, 0, TAU); ctx.ellipse(cx + 60, cy - 20, 60, 36, 0, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill();
  }
  const gy = o.ground ?? 1250;
  ctx.beginPath(); ctx.moveTo(-100, gy); ctx.quadraticCurveTo(W / 2, gy - 60, W + 100, gy); ctx.lineTo(W + 100, H + 100); ctx.lineTo(-100, H + 100); ctx.closePath(); blob(ctx, o.field ? TC.wheat : TC.dirt);
  if (o.field) for (let i = 0; i < 16; i++) { ink(ctx, 4); ctx.strokeStyle = TC.wheat2; ctx.beginPath(); ctx.moveTo(-50 + i * 75, gy + 30); ctx.lineTo(-10 + i * 75 + Math.sin(t * 2 + i) * 6, gy - 20); ctx.stroke(); }
  ctx.fillStyle = o.field ? TC.wheat2 : TC.dirt2; ctx.fillRect(-100, gy + 330, W + 200, H);
}

function stamp(ctx, str, x, y, t, at, o = {}) {  // slammed rubber-stamp text
  const k = prog(t, at, at + 0.14, ease.out);
  if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot ?? -0.08); ctx.scale(lerp(2.2, 1, k), lerp(2.2, 1, k)); ctx.globalAlpha = k;
  ctx.font = `400 ${o.size || 130}px 'Archivo Black'`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(str).width + 70, h = (o.size || 130) * 1.3;
  ctx.fillStyle = o.bg || TC.paper; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 16); ctx.fill(); ink(ctx, 8); ctx.stroke();
  ctx.fillStyle = o.color || TC.red; ctx.fillText(str, 0, 6);
  ctx.restore();
}

function speedLines(ctx, t, cx, cy, n = 22) {
  ink(ctx, 5); ctx.strokeStyle = 'rgba(30,26,31,0.35)';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + hash(i) * 0.2, r0 = 380 + ((t * 900 + hash(i) * 400) % 300);
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a) * (r0 + 160), cy + Math.sin(a) * (r0 + 160)); ctx.stroke();
  }
}

// ---------- shots (hard cuts) ----------

const TSH = {
  map: {
    prep(sc) { sc.T.aus = cue(sc.aus); sc.T.war = cue(sc.war); sfx('stamp', sc.T.at + 0.15, { gain: -14 }); sfx('sample', sc.T.aus, { name: 'pluck', gain: -16 }); sfx('boom', sc.T.war, { gain: -15 }); },
    draw(ctx, sc, t) {
      ctx.fillStyle = '#4fb0e8'; ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 12; i++) { ink(ctx, 4); ctx.strokeStyle = 'rgba(255,255,255,0.35)'; const y = 120 + i * 150; ctx.beginPath(); ctx.moveTo(0, y + Math.sin(t + i) * 8); for (let x = 0; x <= W; x += 60) ctx.lineTo(x, y + Math.sin(x * 0.02 + t * 2 + i) * 8); ctx.stroke(); }
      const k = pop(t, sc.T.aus - 0.15, 0.4);
      if (k > 0) {
        ctx.save(); ctx.translate(540, 900); ctx.scale(k, k);
        const P = ([lo, la]) => [(lo - 134) * 22, -(la + 26) * 26];
        ctx.beginPath(); for (const r of GEOT.aus) r.forEach((p, i) => { const [x, y] = P(p); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
        ctx.fillStyle = '#6a5a3a'; ctx.save(); ctx.translate(12, 14); ctx.fill(); ctx.restore();
        blob(ctx, TC.sand, 8);
        ctx.font = "400 58px 'Archivo Black'"; ctx.textAlign = 'center'; ctx.fillStyle = TC.ink; ctx.fillText('AUSTRALIA', 0, 20);
        if (t > sc.T.war) {  // crossed swords
          const s = pop(t, sc.T.war, 0.3); ctx.save(); ctx.translate(-250, -170); ctx.scale(s * 0.8, s * 0.8);
          for (const r of [-0.8, 0.8]) { ctx.save(); ctx.rotate(r); ctx.beginPath(); ctx.roundRect(-10, -150, 20, 240, 8); blob(ctx, '#d9dde3', 5); ctx.beginPath(); ctx.roundRect(-40, 60, 80, 16, 6); blob(ctx, '#8b5a2b', 5); ctx.restore(); }
          ctx.restore();
        }
        ctx.restore();
      }
      stamp(ctx, '1932', 540, 330, t, sc.T.at + 0.05, { size: 150 });
      if (t > sc.T.war) stamp(ctx, 'WAR!', 540, 1330, t, sc.T.war, { size: 150, rot: 0.06, bg: TC.red, color: TC.white });
    },
  },
  stare: {  // deadpan cutaway: one emu, staring into your soul
    prep(sc) { sfx('sample', sc.T.at + 0.05, { name: 'impactPunch_medium', gain: -15 }); },
    draw(ctx, sc, t) {
      outback(ctx, t, { ground: 1350 });
      const { lt } = local(sc, t), z = 1 + lt * 0.05;
      ctx.save(); ctx.translate(540, 1000); ctx.scale(z, z); ctx.translate(-540, -1000);
      emu(ctx, 430, 1450, 2.1, t, { stare: true, seed: 4 });
      ctx.restore();
      if (sc.stamp) stamp(ctx, sc.stamp, 770, 930, t, sc.T.at, { size: 140, rot: 0.08 });
    },
  },
  horde: {
    prep(sc) { sc.T.farms = cue(sc.farms); for (let x = sc.T.at; x < sc.T.end; x += 0.13) sfx('sample', x, { name: 'footstep_grass', gain: -26, rate: 1.2 }); sfx('sample', sc.T.farms, { name: 'impactWood_heavy', gain: -18 }); },
    draw(ctx, sc, t) {
      outback(ctx, t, { field: true, ground: 820 });
      const { lt } = local(sc, t);
      const n = 26;
      for (let i = 0; i < n; i++) {  // back-to-front rows of running emus
        const row = Math.floor(i / 7), d = 0.34 + row * 0.1, y = 900 + row * 150;
        const x = ((hash(i * 7) * (W + 400) + lt * (180 + row * 60) * (i % 2 ? 1 : -1)) % (W + 400) + W + 400) % (W + 400) - 200;
        emu(ctx, x, y, d, t, { run: t * 12 + i, flip: i % 2 === 0, seed: i });
      }
      // angry farmer, foreground
      ctx.save(); ctx.translate(250, 1700); ctx.scale(1.25, 1.25);
      ctx.beginPath(); ctx.roundRect(-70, -330, 140, 190, 30); blob(ctx, '#4a78c2');
      ctx.save(); ctx.translate(70, -310); ctx.rotate(-2.4 + Math.sin(t * 16) * 0.25); ctx.beginPath(); ctx.roundRect(-16, 0, 32, 130, 14); blob(ctx, '#4a78c2'); ctx.beginPath(); ctx.arc(0, 140, 24, 0, TAU); blob(ctx, TC.skin); ctx.restore();
      ctx.beginPath(); ctx.arc(0, -400, 72, 0, TAU); blob(ctx, TC.skin);
      eyes(ctx, 0, -400, 26, t, 9, { brow: -1.2 });
      ink(ctx, 6); ctx.beginPath(); ctx.moveTo(-20, -355); ctx.lineTo(20, -355); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, -455, 120, 22, 0, 0, TAU); blob(ctx, '#e8c36a', 6); ctx.beginPath(); ctx.roundRect(-55, -520, 110, 70, 26); blob(ctx, '#e8c36a', 6);
      ctx.restore();
      stamp(ctx, '20,000 EMUS', 540, 330, t, sc.T.at + 0.1, { size: 110, rot: -0.05 });
    },
  },
  army: {
    prep(sc) { sc.T.guns = cue(sc.guns); sfx('sample', sc.T.at, { name: 'spaceEngineLow', gain: -20, rate: 0.6 });
      sfx('sample', sc.T.guns - 0.1, { name: 'impactPunch_heavy', gain: -14 }); for (let k = 0; k < 7; k++) sfx('sample', sc.T.guns + 0.15 + k * 0.08, { name: 'impactPlate_light', gain: -18, rate: 1.4 }); },
    draw(ctx, sc, t) {
      const punch = t > sc.T.guns ? 1 + 0.35 * ease.out(prog(t, sc.T.guns - 0.05, sc.T.guns + 0.15)) : 1;
      const firing = t > sc.T.guns + 0.15 && t < sc.T.guns + 0.75, sh = firing ? 14 : 0;
      ctx.save(); ctx.translate(560 + noise1(t * 45, 1) * sh, 1050 + noise1(t * 45, 2) * sh); ctx.scale(punch, punch); ctx.translate(-560, -1050);
      outback(ctx, t, { ground: 1300, sky: t > sc.T.guns ? '#ff9d6b' : TC.sky, sky2: t > sc.T.guns ? '#ffe0b0' : TC.sky2 });
      if (t > sc.T.guns) speedLines(ctx, t, 560, 1050);
      const x = lerp(-500, 520, ease.out(prog(t, sc.T.at, sc.T.at + 1.1)));
      soldier(ctx, x - 150, 1232, 0.62, t, { seed: 1, mood: 'proud' });
      soldier(ctx, x - 20, 1232, 0.62, t, { seed: 5, mood: 'proud', arm: -0.5 });
      lewisGun(ctx, x + 30, 1095, 0.62, t, { fire: t > sc.T.guns + 0.15 && t < sc.T.guns + 0.75, rot: -0.12 });
      truck(ctx, x, 1400, 1.05, t);
      ctx.restore();
    },
  },
  scatter: {
    prep(sc) { sc.T.jam = cue(sc.jam); for (let x = sc.T.at; x < sc.T.jam - 0.2; x += 0.11) sfx('sample', x, { name: 'footstep_concrete', gain: -24, rate: 1.4 });
      sfx('whoosh', sc.T.at, { gain: -18 }); sfx('sample', sc.T.jam, { name: 'click', gain: -10 }); sfx('sample', sc.T.jam + 0.25, { name: 'error', gain: -16 }); mark(sc.T.jam); },
    draw(ctx, sc, t) {
      if (t < sc.T.jam - 0.1) {  // emus bolt in every direction
        outback(ctx, t, { ground: 1150 });
        speedLines(ctx, t, 540, 1150, 26);
        const lt = t - sc.T.at;
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU + 0.3, d = lt * (700 + hash(i) * 400);
          const x = 540 + Math.cos(a) * d, y = 1300 + Math.sin(a) * d * 0.35;
          emu(ctx, x, y, 0.55, t, { run: t * 16 + i, flip: Math.cos(a) < 0, seed: i });
          ctx.fillStyle = 'rgba(217,121,61,0.6)'; ell(ctx, x - Math.cos(a) * 80, y + 10, 70, 26); ctx.fill();
        }
      } else {  // close-up: the gun jams
        outback(ctx, t, { ground: 1500, sky: '#bfe6ff' });
        const k = 1 + 0.08 * ease.out(prog(t, sc.T.jam, sc.T.jam + 1.5));
        ctx.save(); ctx.translate(540, 1100); ctx.scale(k, k); ctx.translate(-540, -1100);
        soldier(ctx, 400, 1900, 1.6, t, { seed: 5, mood: 'shock' });
        lewisGun(ctx, 470, 1560, 1.05, t, { smoke: prog(t, sc.T.jam, sc.T.jam + 1.2), rot: -0.1 });
        ctx.restore();
        stamp(ctx, '*CLICK*', 700, 520, t, sc.T.jam, { size: 120, rot: 0.1, bg: TC.white, color: TC.ink });
      }
    },
  },
  retreat: {
    prep(sc) { sfx('sample', sc.T.at, { name: 'scratch', gain: -16 }); for (let x = sc.T.at + 0.6; x < sc.T.end; x += 0.4) sfx('sample', x, { name: 'footstep_carpet', gain: -22 }); },
    draw(ctx, sc, t) {
      outback(ctx, t, { ground: 1250, sky: '#9fb6c9', sky2: '#dfe7ee' });
      const lt = t - sc.T.at;
      for (let i = 0; i < 5; i++) emu(ctx, 700 + i * 90, 1290 - (i % 2) * 20, 0.42, t, { seed: i + 20, stare: true });
      soldier(ctx, 520 - lt * 150, 1500, 0.8, t, { walk: t * 5, mood: 'sad', flip: true, seed: 1 });
      soldier(ctx, 330 - lt * 150, 1520, 0.8, t, { walk: t * 5 + 1, mood: 'sad', flip: true, flag: true, arm: -0.9, seed: 5 });
      stamp(ctx, '1 MONTH LATER', 540, 330, t, sc.T.at + 0.05, { size: 90, rot: -0.04, bg: TC.paper, color: TC.ink });
    },
  },
  victory: {
    prep(sc) { sc.T.won = cue(sc.won); sfx('sample', sc.T.at, { name: 'confirmation', gain: -14 }); sfx('stamp', sc.T.won, { gain: -12 }); sfx('boom', sc.T.won, { gain: -18 }); },
    draw(ctx, sc, t) {
      outback(ctx, t, { ground: 1400, sky: '#ffd86b', sky2: '#fff1c2' });
      for (let i = 0; i < 16; i++) {  // sunburst
        ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.25)' : 'rgba(255,190,60,0.2)';
        const a0 = (i / 16) * TAU + t * 0.2, a1 = a0 + TAU / 16;
        ctx.beginPath(); ctx.moveTo(540, 900); ctx.lineTo(540 + Math.cos(a0) * 2000, 900 + Math.sin(a0) * 2000); ctx.lineTo(540 + Math.cos(a1) * 2000, 900 + Math.sin(a1) * 2000); ctx.fill();
      }
      ctx.beginPath(); ctx.roundRect(290, 1290, 500, 260, 12); blob(ctx, '#e8e8f0');
      ctx.font = "400 120px 'Archivo Black'"; ctx.textAlign = 'center'; ctx.fillStyle = TC.ink; ctx.fillText('1', 540, 1470);
      emu(ctx, 480, 1290, 1.25, t, { hat: true, medal: true, seed: 8, stare: true });
      for (let i = 0; i < 40; i++) {  // confetti
        const y = ((t - sc.T.at) * (300 + hash(i) * 300) + hash(i * 3) * 400) % 1900 - 100;
        ctx.save(); ctx.translate(hash(i * 5) * W + Math.sin(t * 3 + i) * 30, y); ctx.rotate(t * 5 + i);
        ctx.fillStyle = ['#e1503b', '#1f3b8a', '#6fbf5b', '#ffd23f'][i % 4]; ctx.fillRect(-10, -5, 20, 10); ctx.restore();
      }
      stamp(ctx, 'THE EMUS WON', 540, 380, t, sc.T.won, { size: 110, rot: -0.06, bg: TC.red, color: TC.white });
    },
  },
};

// ---------- setup / composition ----------

let TSS = [];
function initShort(spec, words) {
  initWords(spec, words);
  TSS = sceneList(spec.scenes);
  TSS.forEach((sc, i) => { if (TSH[sc.type].prep) TSH[sc.type].prep(sc); if (i) mark(sc.T.at, 0.05); });
  SCN.chunks = captionChunks(3, 16);
}

function drawComposition(ctx, t) {
  const sc = sceneAt(TSS, t);
  ctx.save(); TSH[sc.type].draw(ctx, sc, t); ctx.restore();  // hard cuts: comedy timing lives in the edit
  drawCaption(ctx, t, { y: 1640, size: 82, upper: true, fill: '#fff', hot: '#ffd23f', stroke: TC.ink, strokeW: 16 });
}

function initPost() { initGrain(33, 50); }
function drawPost(ctx, t) {
  drawGrain(ctx, t, 0.035);
}

window.reviewTimes = () => TSS.flatMap((sc) => [sc.T.at + 0.5, (sc.T.at + sc.T.end) / 2 + 0.4]).map((t) => +Math.min(t, DURATION - 0.1).toFixed(2));
