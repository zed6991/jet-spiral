// Exhibit library: every card type a short can pin to the board.
// Each type: size(e) -> [w, h]; prep(e) resolves cues into e.T; draw(ctx, e, t) draws in the card's
// local space (already translated/rotated/popped); events(e) emits sound cues.
// Common item fields: type, at (cue it pops in), pos [x, y] (optional, auto-laid-out), rot, tag,
// stamps [{text, at, dx, dy, rot, size, color}], pin (color), zoom (camera multiplier), focus (camera cue).
'use strict';

const INK_RED = '#c81e1e';
const TYPE_GREEN = 'rgba(140, 235, 150, 0.95)';
const CREAM_TEXT = 'rgba(250, 244, 230, 0.92)';

function monoWidth(text, size, font = 'Special Elite') {
  const g = makeCanvas(4, 4).getContext('2d');
  g.font = `400 ${size}px '${font}'`;
  return g.measureText(text).width;
}

// progressively reveal an array of lines between two cues (typed or handwritten)
function lineProgress(lines, t, t0, t1) {
  const total = lines.reduce((a, l) => a + l.length, 0) || 1;
  const p = inv(t0, t1, t) * total;
  let used = 0;
  return lines.map((l) => { const v = clamp((p - used) / (l.length || 1)); used += l.length; return v; });
}

function cursor(ctx, x, y, size, t, color) {
  if (Math.floor(t * 2.5) % 2) return;
  ctx.fillStyle = color;
  ctx.fillRect(x, y - size * 0.8, size * 0.5, size * 0.9);
}

function headerBar(ctx, w, h, text, color = 'rgba(40, 70, 110, 0.85)', size = 30) {
  ctx.fillStyle = color;
  ctx.fillRect(-w / 2, -h / 2, w, size * 2.05);
  ctx.fillStyle = '#f3efe4';
  ctx.font = `400 ${size}px 'Archivo Black'`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(text, -w / 2 + 26, -h / 2 + size * 1.05);
}

const EXHIBITS = {
  // Manila case folder: {file, title: [line1, line2], sub, date: {text, at}}
  folder: {
    size: () => [760, 520],
    prep: (e) => { e.T.date = e.date ? cue(e.date.at) : null; },
    draw(ctx, e, t) {
      const [w, h] = [760, 520];
      cut(ctx, [[-w / 2, -h / 2 - 50], [-w / 2 + 240, -h / 2 - 50], [-w / 2 + 280, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], { paper: 'manilaDark', depth: 1.8 });
      cut(ctx, roughen(rectPts(-w / 2, -h / 2 + 10, w, h - 10), 0.5, 41, 20), { paper: 'manila', depth: 0.6, shade: true });
      typed(ctx, e.file || 'CASE FILE', -w / 2 + 26, -h / 2 - 16, 28, 1);
      ctx.fillStyle = 'rgba(30,26,24,0.85)';
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      (e.title || []).forEach((ln, i) => {
        const size = Math.min(58, 680 / Math.max(1, ln.length) * 1.55);
        ctx.font = `400 ${size}px 'Archivo Black'`;
        ctx.fillText(ln, -w / 2 + 40, -h / 2 + 110 + i * 68);
      });
      if (e.sub) typed(ctx, e.sub, -w / 2 + 42, -h / 2 + 230, 28, 1);
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = 'rgba(30,26,24,0.18)';
        ctx.fillRect(-w / 2 + 42, -h / 2 + 270 + i * 34, w * (0.7 - (i % 2) * 0.15), 14);
      }
      if (e.date) stamp(ctx, e.date.text, w / 2 - 190, h / 2 - 90, -0.12, 58, t, e.T.date);
    },
    events: (e) => { sfx('rip', e.T.at); if (e.date) sfx('stamp', e.T.date); },
    noPin: true,
  },

  // Terminal window: {title, lines: [[text, at], ...]}
  terminal: {
    size: () => [640, 470],
    prep: (e) => { e.T.lines = e.lines.map(([, at]) => cue(at)); },
    draw(ctx, e, t) {
      const [w, h] = [640, 470];
      cut(ctx, roughen(rectPts(-w / 2, -h / 2, w, h), 0.4, 12, 20), { paper: 'black', depth: 1.8 });
      cut(ctx, rectPts(-w / 2, -h / 2, w, 54), { paper: 'metal', depth: 0 });
      ['#e8684a', '#eab546', '#9bbf8e'].forEach((c, i) => {
        ctx.fillStyle = c; ctx.beginPath(); ctx.arc(-w / 2 + 34 + i * 34, -h / 2 + 27, 10, 0, TAU); ctx.fill();
      });
      ctx.fillStyle = 'rgba(30,26,24,0.8)';
      ctx.font = "400 24px 'Archivo Black'"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(e.title || 'TERMINAL', 40, -h / 2 + 28);
      let last = null;
      e.lines.forEach(([txt], i) => {
        const p = inv(e.T.lines[i], e.T.lines[i] + 0.45, t);
        if (p <= 0) return;
        typed(ctx, txt, -w / 2 + 34, -h / 2 + 120 + i * 62, 44, p, { color: TYPE_GREEN });
        last = [txt, i, p];
      });
      if (last) {
        const shown = last[0].slice(0, Math.ceil(last[0].length * last[2]));
        cursor(ctx, -w / 2 + 40 + monoWidth(shown, 44), -h / 2 + 120 + last[1] * 62, 44, t, TYPE_GREEN);
      }
    },
    events: (e) => e.T.lines.forEach((t0) => sfx('type', t0, { dur: 0.45 })),
  },

  // Web page that refuses, then gets bypassed: {url, title, sub, denied: cue, blocks: true, bypass: [from, to]}
  browser: {
    size: () => [720, 640],
    prep: (e) => {
      e.T.denied = e.denied ? cue(e.denied) : null;
      e.T.bypass = e.bypass ? e.bypass.map(cue) : null;
    },
    draw(ctx, e, t) {
      const [w, h] = [720, 640];
      cut(ctx, roughen(rectPts(-w / 2, -h / 2, w, h), 0.4, 22, 20), { paper: 'slip', depth: 1.8 });
      ctx.fillStyle = 'rgba(40, 70, 110, 0.85)';
      ctx.fillRect(-w / 2, -h / 2, w, 70);
      ctx.fillStyle = 'rgba(243,239,228,0.95)';
      ctx.beginPath(); ctx.roundRect(-w / 2 + 24, -h / 2 + 16, w - 48, 40, 20); ctx.fill();
      typed(ctx, e.url || '', -w / 2 + 50, -h / 2 + 46, 26, 1);
      ctx.fillStyle = 'rgba(30,26,24,0.85)';
      ctx.font = "400 40px 'Archivo Black'"; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(e.title || '', -w / 2 + 40, -h / 2 + 140);
      if (e.sub) typed(ctx, e.sub, -w / 2 + 42, -h / 2 + 184, 28, 1);
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = 'rgba(30,26,24,0.14)';
        ctx.fillRect(-w / 2 + 42, -h / 2 + 214 + i * 30, w * (0.78 - (i % 2) * 0.2), 12);
      }
      const d = e.T.denied;
      if (d !== null) {
        const np = prog(t, d - 0.05, d + 0.12, ease.back);
        if (np > 0) {
          ctx.save();
          ctx.translate(0, 70);
          ctx.scale(lerp(1.3, 1, np), lerp(1.3, 1, np));
          cut(ctx, roughen(rectPts(-250, -80, 500, 160), 0.4, 7, 20), { paper: 'coral', depth: 1 });
          ctx.fillStyle = '#fff7ee';
          ctx.font = "400 58px 'Archivo Black'"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          const [l1, l2] = (e.deniedText || 'ACCESS DENIED').split(' ');
          ctx.fillText(l1, 0, l2 ? -24 : 4);
          if (l2) ctx.fillText(l2, 0, 34);
          ctx.restore();
        }
        if (e.blocks) {
          const bp = prog(t, d + 0.1, d + 0.35, ease.out);
          for (let i = 0; i < 6 && bp > 0; i++) {
            const bx = -w / 2 + 70 + i * 100, by = h / 2 - 150 - (1 - bp) * 60;
            cut(ctx, roughen(rectPts(bx, by + (i % 2) * 6, 92, 56), 0.4, 60 + i, 12), { paper: 'metal', depth: 0.8, alpha: bp });
          }
          writeText(ctx, e.blocksLabel || 'blocks', 0, h / 2 - 50, { size: 44, align: 'center', color: 'rgba(30,26,24,0.75)', progress: inv(d + 0.2, d + 0.5, t) });
        }
      }
      if (e.T.bypass) {
        const [b0, b1] = e.T.bypass;
        const path = [[-w / 2 - 40, h / 2 - 240], [-w / 2 - 70, h / 2 - 60], [-w / 2 + 40, h / 2 + 30], [0, h / 2 + 60], [w / 2 - 40, h / 2 + 30], [w / 2 + 30, h / 2 - 90], [w / 2 - 60, h / 2 - 190]];
        ink(ctx, path, { w: 13, color: INK_RED, progress: inv(b0, b1, t), seed: 44, taper: [0.5, 0.2] });
        if (t > b1) ink(ctx, [[w / 2 - 110, h / 2 - 160], [w / 2 - 60, h / 2 - 190], [w / 2 - 60, h / 2 - 130]], { w: 12, color: INK_RED, seed: 45, progress: inv(b1, b1 + 0.1, t) });
      }
    },
    events(e) {
      if (e.T.denied !== null) { sfx('slap', e.T.denied - 0.05, { gain: -12 }); sfx('buzz', e.T.denied - 0.03); if (e.blocks) sfx('thuds', e.T.denied + 0.11); }
      if (e.T.bypass) { sfx('marker', e.T.bypass[0], { dur: e.T.bypass[1] - e.T.bypass[0], gain: -18 }); sfx('riser', e.T.bypass[1] - 0.9, { dur: 0.9 }); }
    },
  },

  // Torn newspaper clipping with a quote: {header, quote: [lines], write: [from, to], byline, underline: {line, from, to, at}}
  clipping: {
    size: () => [700, 520],
    prep: (e) => { e.T.write = (e.write || [e.at, e.at + 1.5]).map(cue); e.T.underline = e.underline ? cue(e.underline.at) : null; },
    draw(ctx, e, t) {
      const [w, h] = [700, 520];
      torn(ctx, rectPts(-w / 2, -h / 2, w, h), { paper: 'newsprint', seed: 71, amp: 5, depth: 1.5 });
      ctx.fillStyle = 'rgba(30,26,24,0.9)';
      ctx.font = "400 30px 'Archivo Black'"; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(e.header || '', -w / 2 + 40, -h / 2 + 64);
      ctx.fillRect(-w / 2 + 40, -h / 2 + 82, w - 80, 4);
      const ps = lineProgress(e.quote, t, e.T.write[0], e.T.write[1]);
      e.quote.forEach((ln, i) => {
        if (ps[i] <= 0) return;
        writeText(ctx, ln, -w / 2 + 44, -h / 2 + 180 + i * 92, { size: 82, font: 'DM Serif Display', weight: 400, color: 'rgba(25,22,20,0.95)', progress: ps[i], boil: 0.3 });
      });
      if (e.byline) typed(ctx, e.byline, -w / 2 + 44, h / 2 - 50, 30, inv(e.T.at, e.T.at + 0.9, t));
      if (e.underline) {
        const u = e.underline, y = -h / 2 + 198 + u.line * 92;
        const x0 = -w / 2 + 40 + (u.from ?? 0) * 620, x1 = -w / 2 + 40 + (u.to ?? 0.3) * 620;
        ink(ctx, [[x0, y], [(x0 + x1) / 2, y + 6], [x1, y]], { w: 10, color: INK_RED, progress: inv(e.T.underline, e.T.underline + 0.25, t), seed: 8 });
      }
    },
    events(e) { sfx('marker', e.T.write[0], { dur: e.T.write[1] - e.T.write[0], gain: -23 }); if (e.underline) sfx('marker', e.T.underline, { dur: 0.3, gain: -19 }); },
    pinColor: '#e8c21a',
  },

  // Sticky note: {lines, paper: 'sticky'|'stickyPink', textSize, note: {text, at}}
  sticky: {
    size: () => [330, 330],
    prep: (e) => { e.T.note = e.note ? cue(e.note.at) : null; },
    draw(ctx, e, t) {
      const w = 330, n = e.lines.length;
      cut(ctx, roughen([[-w / 2, -w / 2], [w / 2, -w / 2], [w / 2, w / 2 - 10], [w / 2 - 14, w / 2], [-w / 2, w / 2]], 0.4, 3, 20), { paper: e.paper || 'sticky', depth: 1.2, shade: true });
      const size = e.textSize || (n > 2 ? 60 : 72);
      e.lines.forEach((ln, i) => writeText(ctx, ln, 0, -((n - 1) * size * 0.95) / 2 + i * size * 0.95 + size * 0.3, { size, align: 'center', color: PAL.ink, boil: 0.6 }));
    },
    after(ctx, e, t) {
      if (e.T.note === null) return;
      const p = inv(e.T.note, e.T.note + 0.3, t);
      if (p > 0) writeText(ctx, e.note.text, e.x + 20, e.y + 230, { size: 44, align: 'center', color: CREAM_TEXT, progress: p, rot: -0.04 });
    },
    events(e) { sfx('slap', e.T.at, { gain: -17 }); if (e.T.note !== null) sfx('marker', e.T.note, { dur: 0.4, gain: -22 }); },
    pinColor: '#2d6fd1',
    rot: -0.06,
  },

  // Row of tear-off calendar pages: {pages: [{month, day, note, at}], memo: {under, lines, at}, bracket: {text, at, end}, pan: cue}
  timeline: {
    size: (e) => [e.pages.length * 640 - 60, 800],
    prep(e) {
      e.T.pages = e.pages.map((p) => cue(p.at));
      e.T.memo = e.memo ? cue(e.memo.at) : null;
      e.T.bracket = e.bracket ? [cue(e.bracket.at), e.bracket.end ? cue(e.bracket.end) : cue(e.bracket.at) + 1] : null;
      e.T.pan = e.pan ? cue(e.pan) : null;
    },
    pageX: (e, i) => (i - (e.pages.length - 1) / 2) * 640,
    draw(ctx, e, t) {
      const X = (i) => EXHIBITS.timeline.pageX(e, i);
      const Y = (i) => [0, -60, 20, -40][i % 4];
      e.pages.forEach((pg, i) => {
        const t0 = e.T.pages[i];
        if (i > 0) {
          const a = [X(i - 1), Y(i - 1)], b = [X(i), Y(i)];
          ink(ctx, [[a[0] + 170, a[1] - 20], [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 70], [b[0] - 175, b[1] - 20]], { w: 8, color: '#f4ead3', progress: inv(t0 - 0.2, t0 + 0.15, t), seed: 50 + i });
        }
        calendarPage(ctx, X(i), Y(i), [-0.05, 0.03, -0.02, 0.04][i % 4], pg.month, pg.day, pg.note || '', t0, t, ['#d8342c', '#2d6fd1', '#e8c21a'][i % 3]);
      });
      if (e.memo && t > e.T.memo) {
        const m0 = e.T.memo;
        ctx.save();
        ctx.translate(X(e.memo.under ?? 1), Y(e.memo.under ?? 1) + 330);
        ctx.rotate(-0.02);
        cut(ctx, roughen(rectPts(-300, -52, 600, 104), 0.4, 33, 16), { paper: 'slip', depth: 1 });
        const ps = lineProgress(e.memo.lines, t, m0, m0 + 1.1);
        e.memo.lines.forEach((ln, i) => typed(ctx, ln, -280, -8 + i * 42, 36, ps[i]));
        ctx.restore();
      }
      if (e.T.bracket) {
        const [b0, b1] = e.T.bracket;
        const bp = inv(b0 - 0.05, b0 + 0.45, t);
        if (bp > 0) {
          const xa = X(0), xb = X(e.pages.length - 1), y = -290;
          ink(ctx, [[xa - 60, y + 50], [xa - 40, y], [xb + 40, y], [xb + 60, y + 50]], { w: 11, color: INK_RED, progress: bp, seed: 61, perSeg: 6 });
          writeText(ctx, e.bracket.text, (xa + xb) / 2, y - 36, { size: 92, align: 'center', font: 'Caveat Brush', weight: 400, color: INK_RED, progress: inv(b0 + 0.15, b1, t), rot: -0.02 });
        }
      }
    },
    events(e) {
      e.T.pages.forEach((t0) => { sfx('pin', t0 - 0.15); sfx('marker', t0 + 0.1, { dur: 0.35, gain: -23 }); });
      if (e.T.memo !== null) sfx('type', e.T.memo, { dur: 1.0 });
      if (e.T.bracket) sfx('marker', e.T.bracket[0], { dur: 0.9, gain: -18 });
    },
    shots(e, base) {
      if (e.T.pan === null) return [{ ...base, focus: e.T.at }];
      const n = e.pages.length, half = Math.ceil(n / 2);
      const xA = e.x + (EXHIBITS.timeline.pageX(e, 0) + EXHIBITS.timeline.pageX(e, half - 1)) / 2;
      const xB = e.x + (EXHIBITS.timeline.pageX(e, n - half) + EXHIBITS.timeline.pageX(e, n - 1)) / 2;
      return [{ x: xA, y: e.y + 150, z: 1.0, focus: e.T.at }, { x: xB, y: e.y + 150, z: 1.0, focus: e.T.pan + 0.15 }];
    },
    noPin: true,
    noTilt: true,
  },

  // Email: {header, rows: [[label, value]], circle: {row, at}}
  email: {
    size: () => [680, 430],
    prep: (e) => { e.T.circle = e.circle ? cue(e.circle.at) : null; },
    draw(ctx, e, t) {
      const [w, h] = [680, 430];
      cut(ctx, roughen(rectPts(-w / 2, -h / 2, w, h), 0.4, 81, 20), { paper: 'slipBlue', depth: 1.6 });
      headerBar(ctx, w, h, e.header || 'NEW MESSAGE');
      e.rows.forEach(([a, b], i) => {
        const p = inv(e.T.at + 0.2 + i * 0.18, e.T.at + 0.55 + i * 0.18, t);
        typed(ctx, a, -w / 2 + 34, -h / 2 + 128 + i * 70, 36, p, { color: 'rgba(40,70,110,0.9)' });
        typed(ctx, b, -w / 2 + 170, -h / 2 + 128 + i * 70, 40, p);
      });
      if (e.circle) {
        const r = e.circle.row, tw = monoWidth(e.rows[r][1], 40);
        markerCircle(ctx, -w / 2 + 170 + tw / 2, -h / 2 + 116 + r * 70, tw / 2 + 36, 42, inv(e.T.circle, e.T.circle + 0.4, t), 19);
      }
    },
    events(e) { sfx('type', e.T.at + 0.2, { dur: 0.3 + e.rows.length * 0.18 }); if (e.circle) sfx('marker', e.T.circle, { dur: 0.4, gain: -19 }); },
    pinColor: '#2d6fd1',
    rot: -0.04,
  },

  // Typed document / statement: {header, quote: [lines], write: [from, to], textSize, circle: {line, at}}
  document: {
    size: () => [760, 520],
    prep: (e) => { e.T.write = (e.write || [e.at, e.at + 2]).map(cue); e.T.circle = e.circle ? cue(e.circle.at) : null; },
    draw(ctx, e, t) {
      const [w, h] = [760, 520];
      cut(ctx, roughen(rectPts(-w / 2, -h / 2, w, h), 0.4, 91, 20), { paper: 'whiteSheet', depth: 1.8 });
      ctx.fillStyle = 'rgba(30,26,24,0.9)';
      ctx.font = "400 34px 'Archivo Black'"; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(e.header || '', -w / 2 + 44, -h / 2 + 70);
      ctx.fillRect(-w / 2 + 44, -h / 2 + 88, w - 88, 3);
      const size = e.textSize || 72;
      const ps = lineProgress(e.quote, t, e.T.write[0], e.T.write[1]);
      e.quote.forEach((ln, i) => typed(ctx, ln, -w / 2 + 50, -h / 2 + 190 + i * size * 1.33, size, ps[i]));
      if (e.circle) {
        const tw = monoWidth(e.quote[e.circle.line], size);
        markerCircle(ctx, -w / 2 + 50 + tw / 2, -h / 2 + 190 + e.circle.line * size * 1.33 - size * 0.3, tw / 2 + 30, size * 0.95, inv(e.T.circle, e.T.circle + 0.45, t), 29);
      }
    },
    events(e) { sfx('slap', e.T.at - 0.1, { gain: -14 }); sfx('type', e.T.write[0], { dur: e.T.write[1] - e.T.write[0] - 0.2 }); if (e.circle) sfx('marker', e.T.circle, { dur: 0.45, gain: -18 }); },
    rot: 0.03,
  },

  // Photo print: {img: 'assets/x.jpg' (in the short's folder), caption}
  photo: {
    size: (e) => [e.w || 460, (e.w || 460) + 70],
    draw(ctx, e, t) {
      const w = e.w || 460, h = w + 70;
      const img = TEX['img:' + e.img];
      cut(ctx, roughen(rectPts(-w / 2, -h / 2, w, h), 0.5, strSeed(e.caption || e.img), 20), { paper: 'white', depth: 1.5 });
      const pw = w - 32;
      ctx.save();
      ctx.beginPath(); ctx.rect(-pw / 2, -h / 2 + 16, pw, pw); ctx.clip();
      const sc = pw / Math.min(img.width, img.height);
      ctx.drawImage(img, -img.width * sc / 2, -h / 2 + 16 + pw / 2 - img.height * sc / 2, img.width * sc, img.height * sc);
      const g = ctx.createLinearGradient(0, -h / 2, 0, -h / 2 + pw);
      g.addColorStop(0, 'rgba(255, 245, 225, 0.12)'); g.addColorStop(1, 'rgba(40, 20, 0, 0.18)');
      ctx.fillStyle = g; ctx.fillRect(-pw / 2, -h / 2 + 16, pw, pw);
      ctx.restore();
      if (e.caption) writeText(ctx, e.caption, 0, h / 2 - 20, { size: e.capSize || 40, align: 'center', font: 'Caveat', weight: 700, boil: 0.5 });
    },
    rot: 0.04,
  },

  // Big handwritten marker text straight on the cork: {text, color, textSize, sub: {text, at}}
  note: {
    size: (e) => [Math.min(1000, (e.text.length * (e.textSize || 140)) * 0.5), (e.textSize || 140) * 1.4],
    prep: (e) => { e.T.sub = e.sub ? cue(e.sub.at) : null; },
    draw(ctx, e, t) {
      const size = e.textSize || 140, p = inv(e.T.at - 0.05, e.T.at + 0.7, t);
      writeText(ctx, e.text, 0, size * 0.35, { size, align: 'center', font: 'Caveat Brush', weight: 400, color: e.color || INK_RED, progress: p });
      if (e.T.sub !== null) typed(ctx, e.sub.text, 0, size * 0.35 + 90, 40, inv(e.T.sub, e.T.sub + 0.5, t), { align: 'center', color: CREAM_TEXT });
    },
    events(e) { sfx('marker', e.T.at, { dur: 0.7, gain: -19 }); if (e.T.sub !== null) sfx('type', e.T.sub, { dur: 0.5 }); },
    noPin: true, noCard: true, noTilt: true,
  },
};
EXHIBITS.statement = EXHIBITS.document;

// Tear-off calendar page (shared by the timeline exhibit)
function calendarPage(ctx, x, y, rot, month, day, note, t0, t, pin = '#d8342c') {
  const k = prog(t, t0 - 0.15, t0 + 0.15, ease.back);
  if (k <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot + (1 - k) * 0.25);
  ctx.scale(lerp(1.35, 1, k), lerp(1.35, 1, k));
  ctx.globalAlpha *= clamp(k * 3);
  const w = 330, h = 370;
  cut(ctx, roughen(rectPts(-w / 2, -h / 2, w, h), 0.4, strSeed(month), 16), { paper: 'white', depth: 1.5 });
  cut(ctx, rectPts(-w / 2, -h / 2, w, 92), { paper: 'red', depth: 0 });
  ctx.fillStyle = '#fff7ee';
  ctx.font = "400 58px 'Archivo Black'"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(month, 0, -h / 2 + 50);
  ctx.fillStyle = 'rgba(30,26,24,0.92)';
  ctx.font = "400 170px 'Abril Fatface'";
  ctx.fillText(day, 0, 20);
  writeText(ctx, note, 0, h / 2 - 34, { size: 46, align: 'center', color: '#1f3f8a', progress: inv(t0 + 0.1, t0 + 0.5, t) });
  pushPin(ctx, 0, -h / 2 + 12, pin, 0.9);
  ctx.restore();
}

// Draw one board item: pop-in transform, card body, tag, pin, item stamps.
function drawItem(ctx, e, t) {
  const def = EXHIBITS[e.type];
  const k = def.noCard ? (t >= e.T.at - 0.05 ? 1 : 0) : prog(t, e.T.at - 0.15, e.T.at + 0.15, ease.back);
  if (k <= 0) return;
  const [w, h] = e.size;
  ctx.save();
  ctx.translate(e.x, e.y);
  if (!def.noTilt) {
    ctx.rotate(e.rot + (1 - k) * 0.25);
    const s = lerp(1.35, 1, k);
    ctx.scale(s, s);
    ctx.globalAlpha *= clamp(k * 3);
  }
  def.draw(ctx, e, t);
  if (e.tag) evidenceTag(ctx, w / 2 - 70, -h / 2 + 120, e.tag, 0.1);
  if (!def.noPin) pushPin(ctx, 0, -h / 2 + 10, e.pin || def.pinColor || '#d8342c');
  for (let i = 0; i < e.stamps.length; i++) {
    const s = e.stamps[i];
    stamp(ctx, s.text, s.dx ?? 0, s.dy ?? 0, s.rot ?? -0.12, s.size ?? 90, t, e.T.stamps[i], s.color ? { color: s.color } : {});
  }
  ctx.restore();
  if (def.after) def.after(ctx, e, t);
}
