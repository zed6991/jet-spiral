// Whole-frame finishing: stop-motion exposure flicker, paper grain, film grain, vignette.
'use strict';

const POST = { grain: [], vignette: null };

function initPost() {
  for (let i = 0; i < 4; i++) {
    const c = makeCanvas(512, 512);
    const g = c.getContext('2d');
    const img = g.createImageData(512, 512);
    const r = rng(77 + i);
    for (let p = 0; p < img.data.length; p += 4) {
      const v = 128 + (r() + r() + r() - 1.5) * 90;
      img.data[p] = img.data[p + 1] = img.data[p + 2] = v;
      img.data[p + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    POST.grain.push(c);
  }
}

function drawPost(ctx, t) {
  const bs = Frame.boil;
  // paper tooth over everything - ties all layers onto one physical surface
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = 0.16;
  ctx.drawImage(TEX.Paper003, 0, 0, H, H);
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = 0.07;
  const gi = POST.grain[bs % 4];
  const ox = -Math.floor(hash(bs) * 256), oy = -Math.floor(hash(bs + 9) * 256);
  for (let x = ox; x < W; x += 512) for (let y = oy; y < H; y += 512) ctx.drawImage(gi, x, y);
  ctx.restore();

  // vignette
  ctx.save();
  const vg = ctx.createRadialGradient(W / 2, H * 0.48, H * 0.35, W / 2, H * 0.5, H * 1.05);
  vg.addColorStop(0, 'rgba(30, 18, 10, 0)');
  vg.addColorStop(1, 'rgba(30, 18, 10, 0.42)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
  // stop-motion exposure flicker (subtle)
  const fl = (hash(Math.floor(t * 12) + 5) - 0.5) * 0.035;
  ctx.globalCompositeOperation = fl > 0 ? 'screen' : 'multiply';
  ctx.fillStyle = fl > 0 ? `rgba(255, 240, 215, ${fl})` : `rgba(60, 40, 30, ${-fl})`;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}
