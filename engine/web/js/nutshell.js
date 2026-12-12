// "Nutshell" style: a re-engineering of the flat-vector science look (Kurzgesagt family). Rules:
// deep indigo space, saturated complementary accents, every round form gets flat two-tone shading (hard crescent
// shadow + rim light + soft glow), cute characters with blinking eyes, nothing ever fully still (bob, drift,
// parallax), squash-and-stretch pops, zoom-through transitions between scales.
'use strict';

const NS = {
  bg0: '#1d1846', bg1: '#0c1433', cream: '#fbeee0', peach: '#ffc8a8', peachS: '#e8906f',
  coral: '#ff5d73', coralS: '#c93652', amber: '#ffbe4d', amberS: '#e07b21', teal: '#3fd6c6', tealS: '#1b8f9a',
  violet: '#8a6bff', violetS: '#5a3fc4', ink: '#231b4a', white: '#ffffff',
};
const CELL_COLS = [['teal', 'tealS'], ['coral', 'coralS'], ['amber', 'amberS'], ['violet', 'violetS']];

// ---------- primitives ----------

function shadedBall(ctx, x, y, r, base, shade, o = {}) {
  if (r <= 0) return;
  ctx.save();
  if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = r * 0.9; }
  ctx.fillStyle = shade; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.clip();
  ctx.fillStyle = base; ctx.beginPath(); ctx.arc(x - r * 0.2, y - r * 0.22, r * 0.93, 0, TAU); ctx.fill();  // lit side: hard terminator
  ctx.globalAlpha = 0.55; ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.ellipse(x - r * 0.42, y - r * 0.48, r * 0.22, r * 0.12, -0.7, 0, TAU); ctx.fill();  // specular
  ctx.restore();
}

// cute face: eyes blink on a per-character schedule; mood: 'happy' | 'sad' | 'x'
function face(ctx, x, y, r, t, seed, mood = 'happy', wink = 0) {
  const blinkT = (t + hash(seed) * 3) % 3.1, blink = blinkT < 0.12 ? 0.1 : 1;
  const ex = r * 0.3, ey = -r * 0.02, er = r * 0.11;
  ctx.save();
  ctx.fillStyle = NS.ink; ctx.strokeStyle = NS.ink; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(2, r * 0.07);
  for (const s of [-1, 1]) {
    const shut = s === 1 ? Math.max(1 - wink, 0.08) : 1;
    if (mood === 'x') {
      ctx.beginPath(); ctx.moveTo(x + s * ex - er, y + ey - er); ctx.lineTo(x + s * ex + er, y + ey + er);
      ctx.moveTo(x + s * ex + er, y + ey - er); ctx.lineTo(x + s * ex - er, y + ey + er); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.ellipse(x + s * ex, y + ey, er, er * 1.25 * blink * shut, 0, 0, TAU); ctx.fill();
      if (blink * shut > 0.5) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + s * ex + er * 0.35, y + ey - er * 0.45, er * 0.35, 0, TAU); ctx.fill(); ctx.fillStyle = NS.ink; }
    }
  }
  ctx.beginPath();
  if (mood === 'happy') ctx.arc(x, y + r * 0.2, r * 0.13, 0.15 * Math.PI, 0.85 * Math.PI);
  else ctx.arc(x, y + r * 0.34, r * 0.1, 1.15 * Math.PI, 1.85 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

function cell(ctx, x, y, r, t, seed, o = {}) {
  const [bk, sk] = CELL_COLS[seed % CELL_COLS.length];
  const grey = o.grey || 0;
  const base = grey > 0 ? mixHex(NS[bk], '#8f8aa6', grey) : NS[bk], shade = grey > 0 ? mixHex(NS[sk], '#5d587a', grey) : NS[sk];
  const sq = o.squash || 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(1 + sq, 1 - sq);
  shadedBall(ctx, 0, 0, r, base, shade, { glow: o.glow === false ? null : base + '66' });
  ctx.globalAlpha *= 0.35; ctx.fillStyle = shade; ctx.beginPath(); ctx.arc(r * 0.28, r * 0.3, r * 0.26, 0, TAU); ctx.fill();  // nucleus
  ctx.globalAlpha /= 0.35;
  if (r > 26) face(ctx, 0, -r * 0.05, r, t, seed, o.mood || 'happy');
  ctx.restore();
}

function mixHex(a, b, k) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return '#' + pa.map((v, i) => Math.round(lerp(v, pb[i], k)).toString(16).padStart(2, '0')).join('');
}

// Kurzgesagt-style human: round head, pill body, soft limbs; units ~900 px tall at s = 1, feet at y = 0
function human(ctx, x, y, s, t, o = {}) {
  const col = o.col || NS.peach, sh = o.shade || NS.peachS, cloth = o.cloth || NS.violet, clothS = o.clothS || NS.violetS;
  const bob = Math.sin(t * 1.6 + (o.seed || 0)) * 6;
  ctx.save(); ctx.translate(x, y + bob); ctx.scale(s, s);
  ctx.globalAlpha *= o.alpha ?? 1;
  const pill = (px, py, w, h, c, cs) => {
    ctx.fillStyle = cs; ctx.beginPath(); ctx.roundRect(px - w / 2, py, w, h, w / 2); ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(px - w / 2 - w * 0.25, py - 10, w * 0.95, h, w / 2); ctx.fill(); ctx.restore();
  };
  pill(-70, -330, 90, 330, '#3b3272', '#2a2356'); pill(70, -330, 90, 330, '#3b3272', '#2a2356');                    // legs
  ctx.save(); ctx.translate(-170, -700); ctx.rotate(0.18 + Math.sin(t * 1.3) * 0.04); pill(0, 0, 80, 330, col, sh); ctx.restore();  // arms
  ctx.save(); ctx.translate(170, -700); ctx.rotate(-0.18 - Math.sin(t * 1.3) * 0.04); pill(0, 0, 80, 330, col, sh); ctx.restore();
  pill(0, -760, 300, 470, cloth, clothS);                                                                             // torso
  shadedBall(ctx, 0, -900, 150, col, sh);                                                                              // head
  face(ctx, 0, -900, 150, t, o.seed || 3, 'happy', o.wink || 0);
  ctx.restore();
}

// soft background: gradient, parallax star dust, big blurry bokeh
let NS_STARS = null;
function nsBackground(ctx, t, tint = 0) {
  const g = ctx.createRadialGradient(W / 2, H * 0.42, 50, W / 2, H * 0.5, H * 0.8);
  g.addColorStop(0, mixHex(NS.bg0, '#3a1f5c', tint)); g.addColorStop(1, NS.bg1);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (!NS_STARS) { const r = rng(9); NS_STARS = Array.from({ length: 90 }, () => [r() * W, r() * H, r() * 2.4 + 0.6, r()]); }
  for (const [x, y, s, d] of NS_STARS) {
    const yy = (y - t * (6 + d * 18)) % H, tw = 0.5 + 0.5 * Math.sin(t * 2 + d * 20);
    ctx.fillStyle = `rgba(255,240,255,${0.18 + 0.4 * tw * d})`; ctx.beginPath(); ctx.arc(x, (yy + H) % H, s, 0, TAU); ctx.fill();
  }
  for (let i = 0; i < 5; i++) {
    const bx = (hash(i * 3) * W + Math.sin(t * 0.2 + i) * 40), by = hash(i * 5 + 1) * H, br = 120 + hash(i) * 140;
    const bg = ctx.createRadialGradient(bx, by, 0, bx, by, br);
    bg.addColorStop(0, `rgba(${i % 2 ? '255,93,115' : '63,214,198'},0.07)`); bg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bg; ctx.fillRect(bx - br, by - br, br * 2, br * 2);
  }
}

function bigNumber(ctx, str, label, y, t, at, o = {}) {
  const k = pop(t, at, 0.35);
  if (k <= 0) return;
  ctx.save(); ctx.translate(W / 2, y); ctx.scale(k, k);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `800 ${o.size || 116}px 'Inter'`; ctx.letterSpacing = '-2px';
  ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 6;
  ctx.fillStyle = o.color || NS.cream; ctx.fillText(str, 0, 0);
  ctx.shadowColor = 'transparent';
  ctx.font = `800 34px 'Inter'`; ctx.letterSpacing = '5px'; ctx.fillStyle = o.labelColor || NS.amber;
  ctx.fillText(label, 0, (o.size || 116) * 0.72);
  ctx.restore();
}

// ---------- scenes ----------

const NSCN = {
  body: {  // a person, with cells quietly swapping inside
    draw(ctx, sc, t) {
      nsBackground(ctx, t);
      const { lt } = local(sc, t);
      const z = 1.0 + 0.3 * ease.out(clamp(lt / 3));  // assertive push-in on the hook
      ctx.save(); ctx.translate(W / 2, 1000); ctx.scale(z, z); ctx.translate(-W / 2, -1000);
      const gl = ctx.createRadialGradient(540, 900, 50, 540, 900, 600);
      gl.addColorStop(0, 'rgba(255,190,120,0.18)'); gl.addColorStop(1, 'rgba(255,190,120,0)');
      ctx.fillStyle = gl; ctx.fillRect(0, 200, W, 1400);
      human(ctx, 540, 1400, 1, t, { seed: 3 });
      // sparkles: cells being swapped inside the body
      for (let i = 0; i < 40; i++) {
        const ph = (t * 0.9 + hash(i * 7)) % 1, x = 540 + (hash(i * 11) - 0.5) * 300, y = 700 + hash(i * 13) * 560;
        const a = Math.sin(ph * Math.PI);
        ctx.fillStyle = [NS.teal, NS.coral, NS.amber][i % 3]; ctx.globalAlpha = a * 0.9;
        ctx.beginPath(); ctx.arc(x, y, 6 + a * 6, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
      // hook headline, fully drawn on frame 0
      ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = "800 96px 'Inter'"; ctx.letterSpacing = '-3px'; ctx.fillStyle = NS.cream;
      ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 20; ctx.fillText('You are being', 540, 260);
      ctx.fillStyle = NS.amber; ctx.fillText('replaced.', 540, 370);
      ctx.restore();
    },
  },
  field: {  // a crowd of cells: some die, some divide; the daily count ticks up
    prep(sc) {
      sc.T.count0 = cue(sc.count[0]); sc.T.count1 = cue(sc.count[1]); sc.T.die = cue(sc.die); sc.T.born = cue(sc.born);
      const r = rng(4);
      sc.cells = Array.from({ length: 26 }, (_, i) => ({ x: 90 + r() * 900, y: 640 + r() * 900, r: 40 + r() * 46, d: 0.5 + r() * 0.8, seed: i }));
      sc.cells.sort((a, b) => a.d - b.d);
      sc.dying = new Set([3, 8, 14, 19, 22]); sc.dividing = new Set([1, 6, 11, 17, 24]);
      sfx('sample', sc.T.at, { name: 'glass', gain: -22 });
      [...sc.dying].forEach((_, k) => sfx('sample', sc.T.die + k * 0.12, { name: 'drop', gain: -22, rate: 0.8 }));
      [...sc.dividing].forEach((_, k) => sfx('sample', sc.T.born + 0.1 + k * 0.1, { name: 'pluck', gain: -18, rate: 1 + k * 0.08 }));
      for (let x = sc.T.count0; x < sc.T.count1; x += 0.07) sfx('sample', x, { name: 'tick', gain: -27 });
    },
    draw(ctx, sc, t) {
      nsBackground(ctx, t, 0.4);
      const { lt } = local(sc, t);
      const cz = 1.06 - 0.06 * ease.out(clamp(lt / 2));
      ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(cz, cz); ctx.translate(-W / 2, -H / 2);
      for (const c of sc.cells) {
        const x = c.x + Math.sin(t * 0.7 * c.d + c.seed) * 18 * c.d, y = c.y + Math.cos(t * 0.6 * c.d + c.seed * 2) * 14 * c.d - lt * 8 * c.d;
        if (sc.dying.has(c.seed)) {
          const g = prog(t, sc.T.die, sc.T.die + 0.5), fade = 1 - prog(t, sc.T.die + 0.6, sc.T.die + 1.4);
          if (fade <= 0) {  // leftover dust
            for (let k = 0; k < 6; k++) { ctx.fillStyle = 'rgba(160,150,200,0.4)'; ctx.beginPath(); ctx.arc(x + (hash(k + c.seed) - 0.5) * 80, y + (t - sc.T.die) * 30 + k * 8, 4, 0, TAU); ctx.fill(); }
            continue;
          }
          ctx.save(); ctx.globalAlpha = fade;
          cell(ctx, x, y + (1 - fade) * 40, c.r * c.d * lerp(1, 0.7, g), t, c.seed, { grey: g, mood: g > 0.5 ? 'x' : 'happy' });
          ctx.restore();
        } else if (sc.dividing.has(c.seed)) {
          const g = prog(t, sc.T.born, sc.T.born + 0.8, ease.inOut), rr = c.r * c.d;
          if (g <= 0) { cell(ctx, x, y, rr, t, c.seed); continue; }
          const off = rr * 0.75 * g, sub = rr * lerp(1, 0.78, g), sq = 0.12 * Math.sin(g * Math.PI);
          cell(ctx, x - off, y, sub, t, c.seed, { squash: -sq });
          cell(ctx, x + off, y, sub, t, c.seed + 4, { squash: -sq });
        } else cell(ctx, x, y, c.r * c.d, t, c.seed);
      }
      ctx.restore();
      const v = 330e9 * ease.out(prog(t, sc.T.count0, sc.T.count1, ease.lin));
      bigNumber(ctx, fmtInt(v), 'CELLS REPLACED EVERY DAY', 330, t, sc.T.count0 - 0.1, { size: 104 });
    },
  },
  clock: {  // a stopwatch sweeping once a second while a stream of cells pours through
    prep(sc) { for (let x = sc.T.at + 0.3; x < sc.T.end; x += 1) sfx('sample', x, { name: 'tick', gain: -20 }); },
    draw(ctx, sc, t) {
      nsBackground(ctx, t, 0.7);
      const { lt } = local(sc, t);
      // pouring stream
      for (let i = 0; i < 70; i++) {
        const ph = (lt * 0.9 + hash(i * 3)) % 1, x = 540 + (hash(i * 5) - 0.5) * 760 + Math.sin(ph * 6 + i) * 20, y = -80 + ph * (H + 160);
        const r = 10 + hash(i * 9) * 16;
        cell(ctx, x, y, r, t, i, { glow: false });
      }
      const k = pop(t, sc.T.at, 0.45), cx = 540, cy = 930, R = 300;
      ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k); ctx.translate(-cx, -cy);
      rrect(ctx, cx - 40, cy - R - 90, 80, 70, 16, NS.amberS); rrect(ctx, cx - 70, cy - R - 110, 140, 40, 16, NS.amber);
      shadedBall(ctx, cx, cy, R, NS.cream, '#d9c8b4', { glow: 'rgba(255,220,180,0.35)' });
      ctx.strokeStyle = NS.ink; ctx.lineCap = 'round';
      for (let m = 0; m < 60; m++) {
        const a = (m / 60) * TAU, l = m % 5 ? 18 : 40; ctx.lineWidth = m % 5 ? 4 : 9;
        ctx.beginPath(); ctx.moveTo(cx + Math.sin(a) * (R - 30), cy - Math.cos(a) * (R - 30)); ctx.lineTo(cx + Math.sin(a) * (R - 30 - l), cy - Math.cos(a) * (R - 30 - l)); ctx.stroke();
      }
      const a = ((t - sc.T.at) % 1) * TAU;
      ctx.strokeStyle = NS.coral; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(cx - Math.sin(a) * 40, cy + Math.cos(a) * 40); ctx.lineTo(cx + Math.sin(a) * (R - 60), cy - Math.cos(a) * (R - 60)); ctx.stroke();
      shadedBall(ctx, cx, cy, 24, NS.coral, NS.coralS);
      ctx.restore();
      const n = 3.8e6 * ease.out(prog(t, sc.T.at + 0.2, sc.T.at + 1.4, ease.lin));
      bigNumber(ctx, fmtInt(n), 'CELLS EVERY SECOND', 380, t, sc.T.at + 0.1, { size: 116 });
    },
  },
  twins: {  // the "old you" drifts away and fades; the new you winks
    prep(sc) { sc.T.you = cue(sc.you); sfx('whooshDown', sc.T.at, { dur: 0.7, gain: -20 }); sfx('sample', sc.T.you + 0.4, { name: 'glass', gain: -16 }); },
    draw(ctx, sc, t) {
      nsBackground(ctx, t, 0.2);
      const { lt } = local(sc, t);
      const sep = ease.inOut(prog(t, sc.T.at + 0.2, sc.T.at + 1.6));
      const old = 1 - prog(t, sc.T.you, sc.T.you + 1.4);
      ctx.save(); ctx.globalAlpha = 0.5 * old;
      human(ctx, 540 - 230 * sep, 1420, 0.82, t, { seed: 7, col: '#b9b4d6', shade: '#8a84b3', cloth: '#6d68a0', clothS: '#4f4a84' });
      ctx.restore();
      if (sep > 0.3) {
        ctx.save(); ctx.globalAlpha = old * prog(t, sc.T.at + 0.8, sc.T.at + 1.2);
        ctx.font = "800 30px 'Inter'"; ctx.letterSpacing = '4px'; ctx.textAlign = 'center'; ctx.fillStyle = '#b9b4d6';
        ctx.fillText('YOU, 10 SECONDS AGO', 540 - 230 * sep, 1480); ctx.restore();
      }
      const wink = prog(t, sc.T.you + 0.4, sc.T.you + 0.55) * (1 - prog(t, sc.T.you + 0.9, sc.T.you + 1.05));
      human(ctx, 540 + 200 * sep, 1420, 0.86, t, { seed: 3, wink });
      // sparkle trail on the new you
      for (let i = 0; i < 14; i++) {
        const ph = (t * 1.3 + hash(i)) % 1, a = Math.sin(ph * Math.PI);
        ctx.fillStyle = [NS.teal, NS.amber, NS.coral][i % 3]; ctx.globalAlpha = a;
        ctx.beginPath(); ctx.arc(540 + 200 * sep + (hash(i * 3) - 0.5) * 420, 700 + hash(i * 7) * 700 - ph * 60, 5 + a * 5, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.save(); ctx.globalAlpha = prog(t, sc.T.at + 0.8, sc.T.at + 1.2);
      ctx.font = "800 30px 'Inter'"; ctx.letterSpacing = '4px'; ctx.textAlign = 'center'; ctx.fillStyle = NS.amber;
      ctx.fillText('YOU, NOW', 540 + 200 * sep, 1480); ctx.restore();
      bigNumber(ctx, fmtInt(3.8e6 * Math.min(t, END_HIT)), 'CELLS REPLACED SINCE THIS VIDEO STARTED', 360, t, sc.T.at + 0.3, { size: 108 });
    },
  },
};

function rrect(ctx, x, y, w, h, r, fill) { ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }

// ---------- setup / composition ----------

let NSS = [];
function initShort(spec, words) {
  initWords(spec, words);
  NSS = sceneList(spec.scenes);
  NSS.forEach((sc, i) => { if (NSCN[sc.type].prep) NSCN[sc.type].prep(sc); if (i) { mark(sc.T.at); sfx('whoosh', sc.T.at - 0.1, { gain: -22 }); } });
  SCN.chunks = captionChunks(4, 22);
}

function drawScene(ctx, sc, t) { ctx.save(); NSCN[sc.type].draw(ctx, sc, t); ctx.restore(); }

function drawComposition(ctx, t) {
  const i = NSS.indexOf(sceneAt(NSS, t)), sc = NSS[i], prev = NSS[i - 1];
  const p = prev ? prog(t, sc.T.at - 0.05, sc.T.at + 0.55, ease.inOut) : 1;
  if (p < 1) {  // zoom-through: the old scene scales up past the camera while the new one grows in behind it
    drawScene(ctx, sc, t);
    ctx.save(); ctx.globalAlpha = 1 - p;
    const z = 1 + p * (sc.zoomOut ? -0.4 : 2.2);
    ctx.translate(W / 2, H * 0.48); ctx.scale(z, z); ctx.translate(-W / 2, -H * 0.48);
    drawScene(ctx, prev, t); ctx.restore();
  } else drawScene(ctx, sc, t);
  drawCaption(ctx, t, { y: 1600, size: 70, font: 'Inter', weight: 800, fill: NS.cream, hot: NS.amber, shadow: 'rgba(10,8,40,0.55)', upper: false, ls: '-1px' });
}

function initPost() { initGrain(61, 60); }
function drawPost(ctx, t) {
  drawGrain(ctx, t, 0.045);
  vignette(ctx, 0.4, '8,6,30');
  
}

window.reviewTimes = () => NSS.flatMap((sc) => [sc.T.at + 0.8, (sc.T.at + sc.T.end) / 2 + 0.6]).map((t) => +Math.min(t, DURATION - 0.1).toFixed(2));

// Optional per-film kit: short.json "kit": "<name>" loads js/ns-<name>.js, which adds scene types to NSCN.
window.loadStyleAssets = async () => {
  const spec = await fetch('short/short.json').then((r) => r.json());
  if (!spec.kit) return;
  await new Promise((ok, fail) => {
    const el = document.createElement('script'); el.src = `js/ns-${spec.kit}.js`;
    el.onload = ok; el.onerror = () => fail(new Error(`kit script ${el.src} failed to load`)); document.head.appendChild(el);
  });
};
