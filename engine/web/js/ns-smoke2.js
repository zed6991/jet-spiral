// "Why Is Your Smoke Alarm Radioactive?" v2 (shorts/smoke-alarm): one continuous zoom, no cuts ("powers of ten").
// Four nested worlds, each a 1080x1920 frame with a portal into the next:
//   L0 the house at night -> (window) L1 the bedroom -> (alarm) L2 inside the alarm -> (chamber) L3 molecules.
// The camera is a single depth value d(t): integer = a world filling the screen, fractions = zooming through its portal.
// Dive in for the hook, stay at molecule scale for the physics, rocket out to the street when it screams, dive back for
// the paper shield, then drift out to the quiet house for the last line. Lit by the americium's green glow.
'use strict';

const SJ = { green: '#7dff8a', greenS: '#2fae5a', smoke: '#a7a2c4', smokeS: '#6f6a92', ceil: '#241f58', night: '#0a0f2c' };

// ---------------------------------------------------------------- small helpers

const sjSmooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
function sjText(ctx, str, x, y, size, col, t, at, o = {}) {
  const k = pop(t, at, 0.35); if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.globalAlpha *= o.alpha ?? 1;
  ctx.textAlign = o.align || 'center'; ctx.textBaseline = 'middle';
  ctx.font = `800 ${size}px 'Inter'`; ctx.letterSpacing = o.ls || '-2px';
  ctx.shadowColor = 'rgba(0,0,10,0.55)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 6;
  ctx.fillStyle = col; ctx.fillText(str, 0, 0);
  if (o.strike) { ctx.shadowBlur = 0; const w = ctx.measureText(str).width * o.strike; ctx.fillStyle = NS.coral; ctx.fillRect(-ctx.measureText(str).width / 2 - 10, -5, w + 20, 10); }
  ctx.restore();
}
function sjLabel(ctx, str, x, y, t, at, col = NS.amber, until = 1e9) {
  if (t > until) return;
  const k = pop(t, at, 0.3) * (1 - prog(t, until - 0.25, until)); if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.font = "800 32px 'Inter'"; ctx.letterSpacing = '4px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(str).width + 50;
  rrect(ctx, -w / 2, -29, w, 58, 29, 'rgba(8,8,32,0.78)'); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(-w / 2, -29, w, 58, 29); ctx.stroke();
  ctx.fillStyle = col; ctx.fillText(str, 0, 2); ctx.restore();
}
function sjGlow(ctx, x, y, r, col, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col.replace('A', a)); g.addColorStop(1, col.replace('A', 0));
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
function sjAlarm(ctx, x, y, r, t, o = {}) {   // the round ceiling alarm with a sleepy face
  const strobe = o.scream > 0 && Math.floor(t * 8) % 2;
  shadedBall(ctx, x, y, r, NS.cream, '#cdbfae', { glow: o.scream > 0 ? 'rgba(255,93,115,0.8)' : 'rgba(125,255,138,0.35)' });
  ctx.strokeStyle = '#d8c9b7'; ctx.lineWidth = r * 0.035;
  for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(x, y, r * (0.86 - k * 0.09), 0.25, Math.PI - 0.25); ctx.stroke(); }
  const led = strobe ? '#ffd0d6' : (o.scream > 0 || t % 2 < 0.15 ? NS.coral : NS.coralS);
  shadedBall(ctx, x + r * 0.5, y - r * 0.45, r * 0.08, led, NS.coralS, { glow: led });
  if (o.scream > 0) {
    face(ctx, x, y - r * 0.1, r, t, 5, 'happy');
    ctx.fillStyle = NS.ink; ctx.beginPath(); ctx.ellipse(x, y + r * 0.28, r * 0.15, r * 0.19 * o.scream, 0, 0, TAU); ctx.fill();
  } else face(ctx, x, y - r * 0.1, r, t, 5, 'happy');
}
function sjAlpha(ctx, x, y, s, a = 1) {   // alpha particle: 2 protons + 2 neutrons
  ctx.save(); ctx.globalAlpha *= a;
  sjGlow(ctx, x, y, s * 3.2, 'rgba(255,190,77,A)', 0.45);
  shadedBall(ctx, x - s * 0.5, y - s * 0.4, s, NS.amber, NS.amberS); shadedBall(ctx, x + s * 0.5, y + s * 0.4, s, NS.amber, NS.amberS);
  shadedBall(ctx, x + s * 0.5, y - s * 0.45, s, NS.cream, '#cdbfae'); shadedBall(ctx, x - s * 0.45, y + s * 0.5, s, NS.cream, '#cdbfae');
  ctx.restore();
}

// ---------------------------------------------------------------- the four worlds

const SJL = [
  { // L0 house at night; portal = the upstairs window
    portal: { x: 540, y: 820, k: 0.11, shape: 'rect' },
    draw(ctx, t, T) {
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#070a24'); g.addColorStop(1, '#231a52'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 70; i++) { const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + i)); ctx.fillStyle = `rgba(255,240,255,${0.5 * tw})`; ctx.beginPath(); ctx.arc(hash(i * 3) * W, hash(i * 7) * 900, 1.5 + hash(i) * 2.5, 0, TAU); ctx.fill(); }
      sjGlow(ctx, 860, 300, 260, 'rgba(230,230,255,A)', 0.25); shadedBall(ctx, 860, 300, 80, '#f4f0ff', '#b9b2dd');
      ctx.fillStyle = '#1b1545'; ctx.beginPath(); ctx.ellipse(200, 1500, 700, 260, 0, Math.PI, TAU); ctx.ellipse(900, 1520, 600, 220, 0, Math.PI, TAU); ctx.fill();
      const loud = T ? prog(t, T.screams, T.screams + 0.3) * (1 - prog(t, T.worry + 0.5, T.worry + 1.2)) : 0;
      const shake = loud > 0 ? Math.sin(t * 60) * 6 * loud : 0;
      // neighbours: their windows light up one by one after the scream
      const nb = (x, y, w, h, roof, lightAt) => {
        rrect(ctx, x, y, w, h, 6, '#2b2468'); ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(x - 20, y); ctx.lineTo(x + w / 2, y - h * 0.55); ctx.lineTo(x + w + 20, y); ctx.fill();
        const on = T && t > lightAt && t < T.worry + 1.5; rrect(ctx, x + w * 0.3, y + h * 0.3, w * 0.4, h * 0.3, 6, on ? NS.amber : '#151036');
        if (on) sjGlow(ctx, x + w / 2, y + h * 0.45, 120, 'rgba(255,190,77,A)', 0.35);
      };
      nb(20, 1250, 230, 260, '#3a2f7a', T ? T.screams + 0.4 : 1e9); nb(840, 1270, 220, 240, '#3a2f7a', T ? T.screams + 0.7 : 1e9);
      ctx.save(); ctx.translate(shake, 0);
      rrect(ctx, 330, 700, 420, 840, 10, '#3b3380');                                 // house
      ctx.fillStyle = '#4a3f9a'; ctx.beginPath(); ctx.moveTo(300, 710); ctx.lineTo(540, 470); ctx.lineTo(780, 710); ctx.fill();
      rrect(ctx, 640, 500, 50, 120, 4, '#2b2468');
      rrect(ctx, 490, 1330, 100, 210, 14, '#221c55');                                 // door
      const p = this.portal, pw = W * p.k, ph = H * p.k;
      rrect(ctx, p.x - pw / 2 - 16, p.y - ph / 2 - 16, pw + 32, ph + 32, 10, '#d9cbe8');  // window frame (the room shows through)
      rrect(ctx, p.x - pw / 2 - 30, p.y + ph / 2 + 10, pw + 60, 16, 6, '#d9cbe8');
      const dn = loud > 0 ? NS.coral : '#151036'; rrect(ctx, 380, 1100, 110, 150, 8, dn); rrect(ctx, 590, 1100, 110, 150, 8, dn);
      ctx.restore();
      if (loud > 0) for (let i = 0; i < 4; i++) {                                       // sound rings from the window
        const ph2 = (t * 1.6 + i / 4) % 1; ctx.strokeStyle = `rgba(255,93,115,${(1 - ph2) * 0.8 * loud})`; ctx.lineWidth = 16 * (1 - ph2) + 2;
        ctx.beginPath(); ctx.arc(p.x, p.y, 120 + ph2 * 900, 0, TAU); ctx.stroke();
      }
      ctx.fillStyle = '#120d34'; ctx.fillRect(0, 1540, W, 380);
    },
  },
  { // L1 the bedroom; portal = the alarm on the ceiling
    portal: { x: 540, y: 560, k: 0.2, shape: 'circle' },
    draw(ctx, t, T) {
      const scream = T ? prog(t, T.screams - 0.05, T.screams + 0.1) * (1 - prog(t, T.worry + 0.6, T.worry + 1.3)) : 0;
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1b1650'); g.addColorStop(1, '#0d0b2e'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = SJ.ceil; ctx.fillRect(0, 0, W, 452); ctx.fillStyle = '#332c74'; ctx.fillRect(0, 440, W, 16);
      // moonlight from a window on the right wall
      ctx.fillStyle = 'rgba(200,200,255,0.06)'; ctx.beginPath(); ctx.moveTo(1080, 700); ctx.lineTo(1080, 1000); ctx.lineTo(300, 1500); ctx.lineTo(120, 1400); ctx.fill();
      rrect(ctx, 960, 700, 140, 300, 10, '#3d3790'); rrect(ctx, 975, 715, 110, 270, 6, '#0b1033'); shadedBall(ctx, 1030, 790, 26, '#f4f0ff', '#b9b2dd');
      // green glow under the alarm (the hook)
      sjGlow(ctx, 540, 600, 520, 'rgba(125,255,138,A)', 0.16 + 0.05 * Math.sin(t * 3));
      // bed + sleeper
      rrect(ctx, 150, 1260, 780, 120, 30, '#4a3f9a'); rrect(ctx, 130, 1180, 60, 300, 20, '#2b2468');
      const awake = scream > 0;
      shadedBall(ctx, 290, awake ? 1150 : 1200, 70, NS.peach, NS.peachS); rrect(ctx, 200, 1205, 180, 70, 30, NS.cream);
      if (awake) face(ctx, 290, 1150, 70, t, 2, 'sad');
      else { ctx.strokeStyle = NS.ink; ctx.lineWidth = 5; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(290 + s * 22, 1196, 10, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); } }
      rrect(ctx, 330, 1190, 580, 110, 40, NS.teal); rrect(ctx, 330, 1190, 580, 40, 30, '#5fe6d8');
      if (!awake) for (let i = 0; i < 3; i++) { const ph = (t * 0.5 + i / 3) % 1; ctx.globalAlpha = Math.sin(ph * Math.PI); ctx.font = `800 ${40 + i * 12}px 'Inter'`; ctx.fillStyle = NS.cream; ctx.fillText('z', 360 + ph * 120 + i * 20, 1120 - ph * 220); ctx.globalAlpha = 1; }
      sjAlarm(ctx, 540, 560, W * this.portal.k / 2, t, { scream });
      if (scream > 0 && Math.floor(t * 8) % 2) { ctx.fillStyle = 'rgba(255,60,90,0.22)'; ctx.fillRect(0, 0, W, H); }
    },
  },
  { // L2 inside the alarm: cutaway housing, circuit board, the ionisation chamber; portal = the chamber
    portal: { x: 540, y: 960, k: 0.18, shape: 'circle' },
    draw(ctx, t, T) {
      ctx.fillStyle = '#17134a'; ctx.fillRect(-W, -H, W * 3, H * 3); ctx.fillStyle = SJ.ceil; ctx.fillRect(-W, -H, W * 3, H + 360); ctx.fillStyle = '#332c74'; ctx.fillRect(-W, 360, W * 3, 80); sjGlow(ctx, 540, 1160, 2600, 'rgba(125,255,138,A)', 0.16 + 0.05 * Math.sin(t * 3));
      shadedBall(ctx, 540, 960, 540, NS.cream, '#cdbfae');
      ctx.fillStyle = '#16123c'; ctx.beginPath(); ctx.arc(540, 960, 500, 0, TAU); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.arc(540, 960, 500, 0, TAU); ctx.clip();
      ctx.fillStyle = '#123d46'; ctx.fillRect(0, 560, W, 800);                                      // circuit board
      ctx.strokeStyle = '#1f6b6e'; ctx.lineWidth = 8; ctx.lineCap = 'round';
      const traces = [[120, 700, 420, 700, 420, 880], [960, 760, 700, 760, 700, 900], [160, 1200, 460, 1200, 460, 1040], [940, 1150, 640, 1150, 640, 1040]];
      for (const tr of traces) { ctx.beginPath(); ctx.moveTo(tr[0], tr[1]); for (let i = 2; i < tr.length; i += 2) ctx.lineTo(tr[i], tr[i + 1]); ctx.stroke(); }
      for (let i = 0; i < traces.length; i++) {                                                    // signals pulsing along the traces
        const tr = traces[i], ph = (t * 0.7 + i * 0.25) % 1, seg = ph < 0.6 ? 0 : 1, k = seg ? (ph - 0.6) / 0.4 : ph / 0.6;
        shadedBall(ctx, lerp(tr[seg * 2], tr[seg * 2 + 2], k), lerp(tr[seg * 2 + 1], tr[seg * 2 + 3], k), 9, NS.teal, NS.tealS, { glow: NS.teal });
      }
      rrect(ctx, 330, 1310, 420, 120, 24, NS.amber); rrect(ctx, 330, 1310, 420, 36, 20, '#ffd27a');     // battery
      ctx.font = "800 44px 'Inter'"; ctx.textAlign = 'center'; ctx.fillStyle = NS.ink; ctx.fillText('9V', 540, 1390);
      shadedBall(ctx, 300, 640, 90, '#e6c36a', '#b08a35'); ctx.strokeStyle = '#b08a35'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(300, 640, 50, 0, TAU); ctx.stroke(); // horn
      for (const [x, y, c] of [[800, 1300, NS.violet], [860, 1240, NS.coral], [200, 820, NS.violet]]) { rrect(ctx, x - 30, y - 50, 60, 100, 20, c); }
      ctx.restore();
      // the chamber: a perforated metal can with green light leaking out
      const p = this.portal, r = (W * p.k) / 2;
      sjGlow(ctx, p.x, p.y, r * 4, 'rgba(125,255,138,A)', 0.35 + 0.08 * Math.sin(t * 4));
      shadedBall(ctx, p.x, p.y, r + 18, '#b9b4d6', '#7a74a6');
      ctx.fillStyle = '#211b4f'; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill();
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; shadedBall(ctx, p.x + Math.cos(a) * (r + 9), p.y + Math.sin(a) * (r + 9), 5, '#5c5590', '#3b3378'); }
      shadedBall(ctx, p.x, p.y, r * 0.18, SJ.green, SJ.greenS, { glow: SJ.green });
      if (T && t > T.worry) {                                                                      // the paper shield
        const pk = sjSmooth(T.those - 0.3, T.those + 0.3, t);
        for (let i = 0; i < 9; i++) {
          const ph = (t * 0.9 + i / 9) % 1, a = -Math.PI / 2 + (i - 4) * 0.13, dist = Math.min(ph * 700, pk > 0.5 ? 330 : 700);
          const x = p.x + Math.cos(a) * (r + dist), y = p.y + Math.sin(a) * (r + dist);
          if (dist >= 330 && pk > 0.5) { ctx.fillStyle = 'rgba(255,190,77,0.55)'; ctx.beginPath(); ctx.ellipse(x, y + 6, 22, 8, 0, 0, TAU); ctx.fill(); } else sjAlpha(ctx, x, y, 11);
        }
        if (pk > 0) {
          ctx.save(); ctx.translate(540, lerp(-200, 520, ease.out(pk))); ctx.rotate(-0.04);
          rrect(ctx, -330, -40, 660, 80, 8, '#d8ccb8'); rrect(ctx, -330, -46, 660, 70, 8, '#fbf3e6');
          ctx.strokeStyle = 'rgba(160,150,190,0.5)'; ctx.lineWidth = 3; for (let i = -280; i < 300; i += 46) { ctx.beginPath(); ctx.moveTo(i, -36); ctx.lineTo(i + 30, 14); ctx.stroke(); }
          ctx.restore();
        }
        if (t > T.sealed - 0.2) { const k = sjSmooth(T.sealed - 0.2, T.sealed + 0.3, t); ctx.strokeStyle = `rgba(63,214,198,${k})`; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(p.x, p.y, r + 40 + 10 * Math.sin(t * 5), 0, TAU); ctx.stroke(); }
      }
    },
  },
  { // L3 molecule scale inside the chamber: plates, the speck's glowing surface, alpha particles, ions, smoke
    portal: null,
    draw(ctx, t, T, sim) {
      const g = ctx.createRadialGradient(400, 960, 100, 540, 960, 1300); g.addColorStop(0, '#2a2266'); g.addColorStop(1, '#0d0a2c'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      if (!T) return;
      // day/night time-lapse tint
      const dn = sjSmooth(T.day - 0.2, T.day + 0.3, t) * (1 - sjSmooth(T.until - 0.4, T.until, t));
      if (dn > 0) { const c = Math.sin((t - T.day) * 3) > 0; ctx.fillStyle = c ? `rgba(255,190,77,${0.12 * dn})` : `rgba(60,90,255,${0.16 * dn})`; ctx.fillRect(0, 0, W, H); }
      const cur = sim.cur(t);
      rrect(ctx, 220, 230, 900, 60, 24, NS.coral); rrect(ctx, 220, 1440, 900, 60, 24, NS.teal);
      ctx.font = "800 54px 'Inter'"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = NS.ink; ctx.fillText('+', 270, 262); ctx.fillText('−', 270, 1472);
      sjGlow(ctx, 230, 260, 300, 'rgba(255,93,115,A)', 0.2 * cur); sjGlow(ctx, 230, 1470, 300, 'rgba(63,214,198,A)', 0.2 * cur);
      // the americium speck as a glowing world on the left
      sjGlow(ctx, -60, 960, 800, 'rgba(125,255,138,A)', 0.35);
      shadedBall(ctx, -140, 960, 330, SJ.green, SJ.greenS);
      face(ctx, 60, 930, 150, t, 9, 'happy');
      // alpha particles streaming out
      if (t > T.fires - 0.1 && t < T.screams + 0.2) for (let i = 0; i < 9; i++) {
        const ph = (t * 0.75 + hash(i * 3.3)) % 1, a = -0.75 + i * 0.19, x = 180 + Math.cos(a) * ph * 1100, y = 960 + Math.sin(a) * ph * 1100;
        ctx.strokeStyle = 'rgba(255,190,77,0.35)'; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * 120, y - Math.sin(a) * 120); ctx.lineTo(x, y); ctx.stroke();
        sjAlpha(ctx, x, y, 15, sjSmooth(T.fires - 0.1, T.fires + 0.3, t));
      }
      sim.draw(ctx, t);
    },
  },
];

// molecule simulation for L3: N2 / O2 pairs, knocked into ions; ions + electrons flow between the plates; smoke grabs them
function sjSim(T) {
  const r = rng(31), mols = Array.from({ length: 22 }, (_, i) => ({ x: 330 + r() * 700, y: 360 + r() * 1020, a: r() * TAU, o2: r() < 0.22, hit: i < 12 ? T.knock + i * 0.09 : T.knock + 1 + r() * 8, v: 0.8 + r() * 0.5, s: i, blob: i % 3, stick: T.grab - 0.5 + r() * 2.4 }));
  const blobs = [{ x: 820, y: 640, r: 270 }, { x: 560, y: 1080, r: 330 }, { x: 960, y: 1260, r: 230 }];
  const cur = (t) => sjSmooth(T.flow - 0.2, T.flow + 0.8, t) * (1 - 0.92 * sjSmooth(T.grab, T.drops + 0.3, t));
  const blobPos = (b, i, t) => ({ x: lerp(W + b.r + 200, b.x, ease.out(clamp((t - T.until - i * 0.35) / 2.6))) + Math.sin(t * 0.5 + i) * 30, y: b.y + Math.sin(t * 0.4 + i * 2) * 26 });
  const tau = (t) => Math.max(0, Math.min(t, T.grab) - T.flow) + Math.max(0, t - T.grab) * 0.15;
  function draw(ctx, t) {
    const smokeOn = t > T.until - 0.2;
    for (const m of mols) {
      const ion = t >= m.hit, bx = m.x + Math.sin(t * 0.6 + m.s) * 20;
      let x = bx, y = m.y + Math.cos(t * 0.5 + m.s * 2) * 16;
      if (ion && t > T.flow) y = 330 + ((m.y - 330 + tau(t) * 170 * m.v) % 1080);
      if (ion && smokeOn && t > m.stick) {                                                     // grabbed by a smoke particle
        const bp = blobPos(blobs[m.blob], m.blob, t), b = blobs[m.blob], a = m.a + t * 0.2, k = sjSmooth(m.stick, m.stick + 0.5, t);
        x = lerp(x, bp.x + Math.cos(a) * b.r * 0.95, k); y = lerp(y, bp.y + Math.sin(a) * b.r * 0.95, k);
      }
      const rot = m.a + t * 0.8, dx = Math.cos(rot) * 20, dy = Math.sin(rot) * 20;
      const [c, cs] = ion ? [NS.coral, NS.coralS] : m.o2 ? ['#ff9ec0', '#c9668d'] : [NS.violet, NS.violetS];
      if (ion) sjGlow(ctx, x, y, 70, 'rgba(255,93,115,A)', 0.3);
      ctx.strokeStyle = cs; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(x - dx, y - dy); ctx.lineTo(x + dx, y + dy); ctx.stroke();
      shadedBall(ctx, x - dx, y - dy, 22, c, cs); shadedBall(ctx, x + dx, y + dy, 22, c, cs);
      if (ion && !(smokeOn && t > m.stick)) {                                                  // its freed electron
        const lt = t - m.hit, ex = bx + 60 + Math.min(lt, 0.4) * 200;
        let ey = m.y - 40 - Math.min(lt, 0.4) * 160;
        if (t > T.flow) ey = 1420 - ((1420 - ey + tau(t) * 300 * m.v) % 1080);
        sjGlow(ctx, ex, ey, 40, 'rgba(120,240,255,A)', 0.6); shadedBall(ctx, ex, ey, 9, '#bff8ff', NS.tealS);
      }
    }
    if (smokeOn) blobs.forEach((b, i) => {                                                     // giant smoke particles
      const bp = blobPos(b, i, t);
      ctx.save(); ctx.globalAlpha = 0.93;
      for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + i, rr = b.r * (0.45 + 0.12 * hash(k + i * 7)); shadedBall(ctx, bp.x + Math.cos(a) * b.r * 0.42, bp.y + Math.sin(a) * b.r * 0.42, rr, SJ.smoke, SJ.smokeS); }
      shadedBall(ctx, bp.x, bp.y, b.r * 0.62, SJ.smoke, SJ.smokeS);
      ctx.restore();
    });
  }
  return { draw, cur, blobPos: (i, t) => blobPos(blobs[i], i, t) };
}

// ---------------------------------------------------------------- camera

function sjDepth(t, K) {
  for (let i = 0; i < K.length - 1; i++) if (t < K[i + 1][0]) { const [t0, d0] = K[i], [t1, d1, fn] = K[i + 1]; return lerp(d0, d1, (fn || ease.inOut)(clamp((t - t0) / (t1 - t0)))); }
  return K[K.length - 1][1];
}
function sjLevel(ctx, n, t, T, sim, budget, view) {
  SJL[n].draw(ctx, t, T, sim);
  const p = SJL[n].portal; if (!p || budget <= 0) return;
  const size = view * p.k;                                   // child's on-screen width as a fraction of the screen
  if (size < 0.03) return;
  const alpha = p.shape === 'rect' ? 1 : sjSmooth(0.32, 0.62, size);
  if (alpha <= 0) return;
  ctx.save();
  const pw = W * p.k, ph = H * p.k;
  ctx.beginPath();
  if (p.shape === 'rect') ctx.rect(p.x - pw / 2, p.y - ph / 2, pw, ph);
  else ctx.arc(p.x, p.y, lerp(pw / 2, Math.hypot(pw, ph) / 2 + 2, sjSmooth(0.35, 0.95, size)), 0, TAU);
  ctx.clip(); ctx.globalAlpha *= alpha;
  ctx.translate(p.x, p.y); ctx.scale(p.k, p.k); ctx.translate(-W / 2, -H / 2);
  sjLevel(ctx, n + 1, t, T, sim, budget - 1, size);
  ctx.restore();
}
function sjWorld(ctx, t, d, T, sim) {
  const n = Math.min(3, Math.max(0, Math.floor(d))), f = d - n;
  ctx.save();
  if (n < 3) {
    const p = SJL[n].portal, k = p.k, z = Math.pow(1 / k, f);
    const Px = (k * W / 2 - p.x) / (k - 1), Py = (k * H / 2 - p.y) / (k - 1);   // the fixed point of the zoom into the portal
    ctx.translate(Px, Py); ctx.scale(z, z); ctx.translate(-Px, -Py);
    sjLevel(ctx, n, t, T, sim, 2, z);
  } else {
    const z = 1 + f * 0.25; ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
    sjLevel(ctx, 3, t, T, sim, 0, z);
  }
  ctx.restore();
}

// ---------------------------------------------------------------- HUD: the ion-current "heartbeat"

function sjMonitor(ctx, t, T, sim, y, a) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a;
  rrect(ctx, 70, y, 940, 190, 34, 'rgba(8,8,32,0.8)');
  const dead = sim.cur(t) < 0.3;
  ctx.strokeStyle = dead ? NS.coral : NS.teal; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(70, y, 940, 190, 34); ctx.stroke();
  ctx.font = "800 28px 'Inter'"; ctx.letterSpacing = '4px'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = NS.cream;
  ctx.fillText('ION CURRENT', 110, y + 40);
  ctx.textAlign = 'right'; ctx.fillStyle = dead ? (Math.floor(t * 6) % 2 ? NS.coral : NS.cream) : NS.teal;
  ctx.fillText(dead ? 'DROPPED!' : t > T.day && t < T.until ? (Math.sin((t - T.day) * 3) > 0 ? 'DAY · STEADY' : 'NIGHT · STEADY') : 'STEADY', 970, y + 40);
  ctx.beginPath();
  for (let i = 0; i <= 120; i++) {
    const tt = t - 3 + (i / 120) * 3, c = tt < 0 ? 0 : sim.cur(tt), wob = Math.sin(tt * 40) * 6 * c + Math.sin(tt * 13) * 4 * c;
    const x = 110 + (i / 120) * 860, yy = y + 160 - c * 90 + wob;
    i ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy);
  }
  ctx.strokeStyle = dead ? NS.coral : NS.teal; ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 16; ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- the one scene

NSCN.journey = {
  prep(sc) {
    const T = sc.T;
    Object.assign(T, {
      radio: cue('radioactive'), many: cue('Many smoke'), am: cue('americium'), metal: cue('a metal'), react: cue('nuclear reactors'), mill: cue('millionth'),
      why: cue('So why'), fires: cue('fires out'), knock: cue('knock electrons'), flow: cue('electric current'), plates: cue('metal plates'),
      day: cue('Day and night'), never: cue('never stops'), until: cue('Until smoke'), grab: cue('grab'), drops: cue('current drops'), screams: cue('alarm screams'),
      worry: cue("And don't worry"), those: cue('Those particles'), paper: cue('paper'), sealed: cue('sealed'), your: cue('Your smoke alarm'),
      smelling: cue('smelling'), listening: cue('listening'), silence: cue('silence'),
    });
    sc.sim = sjSim(T);
    sc.K = [
      [0, 1.0], [T.many - 0.1, 1.14, ease.lin], [T.am + 0.6, 2.0], [T.why - 0.1, 2.14, ease.lin], [T.fires - 0.2, 3.0],
      [T.screams - 0.08, 3.12, ease.lin], [T.screams + 0.75, 0.0, ease.out], [T.worry + 0.1, 0.0], [T.those - 0.1, 2.0],
      [T.your, 2.06, ease.lin], [T.silence + 0.6, 0.32], [T.silence + 3, 0.3, ease.lin],
    ];
    [[T.many - 0.1, 1.4], [T.why - 0.1, 1.6], [T.screams, 0.8], [T.worry + 0.1, 1.6], [T.your, 3]].forEach(([x, dur]) => mark(x, dur));
    sfx('type', T.radio - 0.1, { dur: 2.2, gain: -20 }); sfx('pin', T.radio + 1.4, { gain: -15 }); sfx('whoosh', T.day - 0.1, { gain: -17 }); sfx('pin', T.day + 0.9, { gain: -16 }); mark(T.radio + 1.4, 0.5); mark(T.day, 0.6);
    sfx('whoosh', T.many - 0.1, { gain: -14 }); sfx('pin', T.am + 0.1, { gain: -12 }); sfx('stamp', T.react, { gain: -13 }); sfx('pin', T.mill, { gain: -12 });
    sfx('whoosh', T.why - 0.1, { gain: -13 }); sfx('zip', T.fires, { gain: -13 });
    for (let k = 0; k < 8; k++) sfx('stamp', T.knock + k * 0.09, { gain: -21 });
    sfx('vibrate', T.flow, { dur: T.until - T.flow, gain: -24 }); sfx('pin', T.plates + 0.2, { gain: -13 }); sfx('pin', T.never + 0.1, { gain: -12 });
    sfx('whoosh', T.until, { gain: -14 }); sfx('riser', T.grab, { dur: T.screams - T.grab, gain: -16 }); sfx('boom', T.drops + 0.1, { gain: -10 });
    sfx('buzz', T.screams, { gain: -8 }); sfx('whoosh', T.screams + 0.05, { gain: -10 });
    sfx('pin', T.worry, { gain: -12 }); sfx('whoosh', T.those - 0.6, { gain: -13 });
    for (let k = 0; k < 3; k++) sfx('stamp', T.paper + 0.1 + k * 0.25, { gain: -15 });
    sfx('pin', T.sealed, { gain: -12 }); sfx('whoosh', T.your, { gain: -16 }); sfx('pin', T.smelling, { gain: -14 }); sfx('pin', T.silence, { gain: -11 });
  },
  draw(ctx, sc, t) {
    const T = sc.T, sim = sc.sim, d = sjDepth(t, sc.K);
    sjWorld(ctx, t, d, T, sim);
    // bloom: the glow of the americium bleeds over everything
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.22; ctx.filter = 'blur(18px)'; ctx.drawImage(ctx.canvas, 0, 0, W, H); ctx.restore();

    // ---- words on screen (screen space)
    if (t < T.many + 0.3) {
      const a = 1 - prog(t, T.many - 0.2, T.many + 0.3);
      sjText(ctx, 'Something on your', 540, 170, 80, NS.cream, t, 0, { alpha: a });
      sjText(ctx, 'ceiling is', 540, 262, 80, NS.cream, t, 0, { alpha: a });
      sjText(ctx, 'radioactive.', 540, 380, 120, SJ.green, t, 0, { alpha: a });
    }
    sjLabel(ctx, 'AMERICIUM-241', 540, 1330, t, T.am, SJ.green, T.why - 0.2);
    if (t > T.metal && t < T.mill - 0.1) {                         // where it comes from: a reactor in a bubble
      const k = pop(t, T.metal, 0.4) * (1 - prog(t, T.mill - 0.5, T.mill - 0.1));
      ctx.save(); ctx.translate(540, 300); ctx.scale(k, k);
      shadedBall(ctx, 0, 0, 190, '#2b2468', '#1b1650', { glow: 'rgba(255,255,255,0.15)' });
      rrect(ctx, -100, -10, 90, 120, 26, '#cdbfae'); rrect(ctx, -90, -10, 70, 120, 22, NS.cream); rrect(ctx, 20, 10, 80, 100, 22, '#cdbfae'); rrect(ctx, 28, 10, 62, 100, 18, NS.cream);
      for (let i = 0; i < 4; i++) { const ph = (t * 0.6 + i / 4) % 1; ctx.globalAlpha = (1 - ph) * k; shadedBall(ctx, -55 + Math.sin(i * 2) * 14, -30 - ph * 110, 26 + ph * 26, '#ffffff', '#d8d4ea'); } ctx.globalAlpha = 1;
      ctx.restore();
      sjLabel(ctx, 'MADE IN NUCLEAR REACTORS', 540, 540, t, T.react - 0.15, NS.cream, T.mill - 0.1);
    }
    if (t > T.mill - 0.1 && t < T.why) {
      bigNumber(ctx, '0.0000003 g', 'LESS THAN A MILLIONTH OF A GRAM', 300, t, T.mill - 0.1, { size: 110, color: SJ.green });
    }
    if (t > T.why - 0.1 && t < T.fires + 0.4) sjText(ctx, 'So why is it there?', 540, 250, 84, NS.cream, t, T.why - 0.1, { alpha: 1 - prog(t, T.fires, T.fires + 0.4) });
    sjLabel(ctx, 'ALPHA PARTICLES', 540, 520, t, T.fires + 0.1, NS.amber, T.knock - 0.1);
    sjLabel(ctx, 'ELECTRONS KNOCKED OFF', 540, 520, t, T.knock + 0.1, '#bff8ff', T.flow - 0.1);
    sjLabel(ctx, 'AIR NOW CONDUCTS', 540, 1360, t, T.plates, NS.teal, T.day - 0.1);
    const mon = sjSmooth(T.flow - 0.3, T.flow + 0.2, t) * (1 - sjSmooth(T.screams - 0.1, T.screams + 0.1, t));
    sjMonitor(ctx, t, T, sim, 120, mon);
    if (t > T.until - 0.1 && t < T.screams) sjText(ctx, 'Until smoke drifts in...', 540, 400, 72, NS.cream, t, T.until - 0.1, { alpha: 1 - prog(t, T.grab + 0.4, T.grab + 0.8) });
    if (t > T.grab) { const bp = sim.blobPos(1, t); sjLabel(ctx, 'SMOKE PARTICLE', bp.x, bp.y, t, T.grab, NS.cream, T.screams - 0.05); }
    if (t > T.screams && t < T.worry) sjText(ctx, 'BEEP! BEEP! BEEP!', 540 + Math.sin(t * 70) * 6, 300, 112, NS.coral, t, T.screams + 0.1);
    if (t > T.worry - 0.1 && t < T.your) sjText(ctx, "Don't worry.", 540, 230, 96, NS.teal, t, T.worry - 0.1, { alpha: 1 - prog(t, T.those + 0.2, T.those + 0.6) });
    sjLabel(ctx, 'PAPER STOPS THEM', 540, 1380, t, T.paper, NS.amber, T.your - 0.1);
    sjLabel(ctx, 'SEALED IN FOIL + CERAMIC', 540, 1470, t, T.sealed - 0.1, NS.teal, T.your - 0.1);
    if (t > T.smelling - 0.1 && t < T.listening - 0.1) sjText(ctx, 'Not smelling for smoke...', 540, 260, 74, NS.cream, t, T.smelling - 0.1, { strike: prog(t, T.smelling + 0.4, T.smelling + 0.8) });
    if (t > T.listening - 0.1) {
      sjText(ctx, "It's listening for", 540, 230, 80, NS.cream, t, T.listening - 0.1);
      sjText(ctx, 'silence.', 540, 360, 140, NS.teal, t, T.silence);
    }
  },
};
