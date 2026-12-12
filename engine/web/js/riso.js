// Risograph test style: two inks (fluoro pink + blue) overprinted with multiply, halftone dots, misregistration and grain.
'use strict';

const PINKI = '#ff4f8b', BLUEI = '#2b59c3', YEL = '#ffd23f', PAPER = '#f3ecdc';
let LAYER = null;

// draw one ink on its own layer, then multiply it onto the page with an offset (misregistration)
function ink(ctx, color, dx, dy, draw) {
  if (!LAYER) LAYER = makeCanvas(W, H);
  const l = LAYER.getContext('2d');
  l.setTransform(1, 0, 0, 1, 0, 0); l.globalCompositeOperation = 'source-over'; l.clearRect(0, 0, W, H);
  l.fillStyle = l.strokeStyle = color; draw(l);
  l.globalCompositeOperation = 'destination-out';            // speckled ink coverage
  for (let i = 0; i < 9000; i++) { l.globalAlpha = hash(i * 13) * 0.5; l.fillRect(hash(i) * W, hash(i * 7 + 3) * H, 2, 2); }
  l.globalAlpha = 1;
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.92; ctx.drawImage(LAYER, dx, dy); ctx.restore();
}
// halftone disc: dots shrink toward the edge
function halftone(l, cx, cy, r, step = 18) {
  for (let y = cy - r; y < cy + r; y += step) for (let x = cx - r; x < cx + r; x += step) {
    const d = Math.hypot(x - cx, y - cy) / r; if (d > 1) continue;
    l.beginPath(); l.arc(x, y, step * 0.55 * (1 - d * 0.75), 0, TAU); l.fill();
  }
}
// caption words: 0 = 'YOUR WEIGHT' (blue), 1 = 'SQUEEZES…' (pink), laid out together
function capText(l, part) {
  l.font = "400 58px 'Archivo Black'"; l.textAlign = 'left';
  const a = 'YOUR WEIGHT ', b = 'SQUEEZES…', wa = l.measureText(a).width, x0 = 540 - (wa + l.measureText(b).width) / 2;
  l.fillText(part ? b : a, part ? x0 + wa : x0, 1770);
}
function limb(l, pts, w) { l.lineWidth = w; l.lineCap = l.lineJoin = 'round'; l.beginPath(); pts.forEach(([x, y], i) => (i ? l.lineTo(x, y) : l.moveTo(x, y))); l.stroke(); }

PROTO.draw = (ctx, t) => {
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
  // yellow ink: sun + caption bar
  ink(ctx, YEL, 0, 0, (l) => { l.beginPath(); l.arc(760, 760, 250, 0, TAU); l.fill(); l.fillRect(0, 1660, W, 160); });
  // pink ink: halftone glow, scarf, speed stripes, title shadow
  ink(ctx, PINKI, 7, 4, (l) => {
    halftone(l, 760, 760, 360);
    l.beginPath(); l.moveTo(520, 905); l.quadraticCurveTo(380, 860, 260, 930); l.lineTo(250, 880); l.quadraticCurveTo(380, 800, 540, 880); l.fill();
    for (let i = 0; i < 5; i++) l.fillRect(60, 1180 + i * 34, 300 - i * 40, 14);
    l.font = "400 150px 'Archivo Black'"; l.textAlign = 'center'; l.fillText('WHY IS ICE', 548, 290); l.fillText('SLIPPERY?', 548, 440);
    capText(l, 1);
  });
  // blue ink: skater silhouette, ice bands, title, caption
  ink(ctx, BLUEI, 0, 0, (l) => {
    l.beginPath(); l.arc(575, 820, 58, 0, TAU); l.fill();
    limb(l, [[548, 905], [500, 1080]], 100);                                   // torso
    limb(l, [[505, 1080], [575, 1200], [610, 1325]], 52);                    // front leg
    limb(l, [[495, 1080], [370, 1150], [235, 1175]], 48);                    // back leg
    limb(l, [[548, 930], [660, 960], [770, 900]], 34);                       // arms out
    limb(l, [[540, 935], [430, 990], [330, 960]], 34);
    limb(l, [[560, 1350], [690, 1350]], 12); limb(l, [[200, 1205], [300, 1185]], 12);   // blades
    for (let i = 0; i < 4; i++) l.fillRect(0, 1390 + i * 62, W, 26 - i * 4);
    l.font = "400 150px 'Archivo Black'"; l.textAlign = 'center'; l.fillText('WHY IS ICE', 540, 286); l.fillText('SLIPPERY?', 540, 436);
    capText(l, 0);
  });
  // paper grain
  for (let i = 0; i < 5000; i++) { ctx.fillStyle = `rgba(80,60,30,${hash(i * 5 + 1) * 0.12})`; ctx.fillRect(hash(i * 11) * W, hash(i * 17 + 2) * H, 2, 2); }
};
