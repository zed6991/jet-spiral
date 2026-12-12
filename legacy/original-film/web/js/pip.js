// "Pip" - the little cut-paper puppet. Jointed like a traditional cut-out animation puppet.
'use strict';

const PIP_DEFAULT = {
  x: 0, y: 0, s: 1, flip: false, lean: 0, headTilt: 0,
  armL: 0.25, armR: -0.25, legL: 0.08, legR: -0.08, sit: false,
  blink: false, look: [0, 0], mouth: 'smile',
  coat: 'mustard', hat: 'teal', pom: 'coral', scarf: 'coral', hatStyle: 'beanie',
  wind: 0, seed: 1, depth: 1, cheeks: true, bob: 0,
};

// local -> world for a point under the puppet transform
function pipToWorld(p, lx, ly) {
  const sx = p.flip ? -1 : 1;
  const c = Math.cos(p.lean), s = Math.sin(p.lean);
  const x = lx * sx, y = ly;
  return [p.x + (x * c - y * s) * p.s, p.y + (x * s + y * c) * p.s];
}

function armEnd(shoulder, ang, len = 50) {
  return [shoulder[0] + Math.sin(ang) * len, shoulder[1] + Math.cos(ang) * len];
}

function drawPip(ctx, opts) {
  const p = { ...PIP_DEFAULT, ...opts };
  const k = p.seed * 101;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.lean);
  ctx.scale(p.flip ? -p.s : p.s, p.s);
  ctx.translate(0, p.bob);

  const hipY = p.sit ? -10 : -46;
  const shoulderY = hipY - 58;
  const headY = shoulderY - 44;
  const shL = [-19, shoulderY + 6];
  const shR = [19, shoulderY + 6];

  // back arm (right side of body when facing right is the "far" arm)
  const handB = armEnd(shR, p.armR, 50);
  ink(ctx, [shR, [lerp(shR[0], handB[0], 0.5) + 3, lerp(shR[1], handB[1], 0.5)], handB], { w: 6.5, seed: k + 1, boil: 0.8 });
  cut(ctx, circlePts(handB[0], handB[1], 7.5, 7.5, 14), { paper: 'cream', depth: 0.5 });

  // legs
  const legs = p.sit
    ? [[[-4, hipY - 2], [30, hipY + 6], [60, hipY + 14]], [[12, hipY - 2], [44, hipY + 4], [76, hipY + 10]]]
    : [[[-10, hipY], [-10 + Math.sin(p.legL) * 24, hipY + 24], [-12 + Math.sin(p.legL) * 48, 0]],
       [[10, hipY], [10 + Math.sin(p.legR) * 24, hipY + 24], [12 + Math.sin(p.legR) * 48, 0]]];
  const drawLegs = () => legs.forEach((lg, i) => {
    ink(ctx, lg, { w: 7, seed: k + 3 + i, boil: 0.8 });
    const f = lg[2];
    cut(ctx, circlePts(f[0] + 6, f[1] - 4, 11, 7, 16), { paper: 'plum', depth: 0.5 });
  });
  if (!p.sit) drawLegs();

  // coat (bell shape)
  const coat = [[-22, shoulderY - 2], [22, shoulderY - 2], [30, hipY - 4], [38, hipY + 10], [0, hipY + 16], [-38, hipY + 10], [-30, hipY - 4]];
  cut(ctx, roughen(coat, 0.9, k + 5, 8).map((q) => q), { paper: p.coat, depth: p.depth, shade: true, smooth: true });
  if (p.sit) drawLegs();
  // coat details: seam + buttons
  ink(ctx, [[2, shoulderY + 6], [3, hipY + 12]], { w: 2.2, seed: k + 6, alpha: 0.45, boil: 0.6 });
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = PAL.ink;
    ctx.globalAlpha = 0.75;
    ctx.beginPath(); ctx.arc(-6, shoulderY + 20 + i * 18, 2.6, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
  }
  // pocket
  ink(ctx, [[12, hipY - 8], [24, hipY - 7]], { w: 2.2, seed: k + 8, alpha: 0.5, boil: 0.6 });

  // scarf + tail
  cut(ctx, roughen([[-24, shoulderY - 10], [24, shoulderY - 10], [24, shoulderY + 4], [-24, shoulderY + 4]], 0.8, k + 9, 6), { paper: p.scarf, depth: 0.6 });
  const tw = Math.sin(Frame.st * 9 + p.seed) * 5 * (0.4 + p.wind);
  const tail = [[-16, shoulderY - 2], [-30 - p.wind * 16, shoulderY + 14 + tw], [-36 - p.wind * 30, shoulderY + 34 - tw],
    [-24 - p.wind * 26, shoulderY + 40 - tw], [-18 - p.wind * 12, shoulderY + 20 + tw * 0.5], [-8, shoulderY + 6]];
  cut(ctx, tail, { paper: p.scarf, depth: 0.6, smooth: true });
  // scarf stripes
  ink(ctx, [[-8, shoulderY - 9], [-10, shoulderY + 3]], { w: 3, color: PAL.cream, alpha: 0.7, seed: k + 10, boil: 0.5 });
  ink(ctx, [[8, shoulderY - 9], [6, shoulderY + 3]], { w: 3, color: PAL.cream, alpha: 0.7, seed: k + 11, boil: 0.5 });

  // front arm
  const handF = armEnd(shL, p.armL, 50);
  ink(ctx, [shL, [lerp(shL[0], handF[0], 0.5) - 3, lerp(shL[1], handF[1], 0.5)], handF], { w: 6.5, seed: k + 12, boil: 0.8 });
  cut(ctx, circlePts(handF[0], handF[1], 7.5, 7.5, 14), { paper: 'cream', depth: 0.5 });

  // head
  ctx.save();
  ctx.translate(0, headY);
  ctx.rotate(p.headTilt);
  cut(ctx, roughen(circlePts(0, 0, 36, 34, 40), 0.7, k + 13, 6), { paper: 'cream', depth: p.depth, shade: true });
  // face
  const [lx, ly] = p.look;
  const ex = 12, ey = 2;
  if (p.blink) {
    ink(ctx, [[-ex - 5 + lx, ey + ly], [-ex + 5 + lx, ey + ly + 1]], { w: 3, seed: k + 14 });
    ink(ctx, [[ex - 5 + lx, ey + ly], [ex + 5 + lx, ey + ly + 1]], { w: 3, seed: k + 15 });
  } else {
    ctx.fillStyle = PAL.ink;
    for (const sx of [-ex, ex]) {
      ctx.beginPath(); ctx.ellipse(sx + lx, ey + ly, 3.8, 5.2, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(sx + lx + 1.2, ey + ly - 1.8, 1.3, 0, TAU); ctx.fill();
      ctx.fillStyle = PAL.ink;
    }
  }
  if (p.cheeks) {
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = PAPERS.pink;
    ctx.beginPath(); ctx.ellipse(-21 + lx * 0.5, 13, 6.5, 4.5, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(21 + lx * 0.5, 13, 6.5, 4.5, 0, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
  }
  const mx = lx * 0.8, my = 15 + ly * 0.5;
  if (p.mouth === 'smile') ink(ctx, [[mx - 7, my], [mx, my + 5], [mx + 7, my]], { w: 2.8, seed: k + 16, perSeg: 6 });
  else if (p.mouth === 'grin') {
    ctx.save(); ctx.beginPath(); ctx.moveTo(mx - 9, my - 1); ctx.quadraticCurveTo(mx, my + 13, mx + 9, my - 1); ctx.closePath();
    ctx.fillStyle = PAL.ink; ctx.fill(); ctx.restore();
  } else if (p.mouth === 'o') {
    ctx.fillStyle = PAL.ink; ctx.beginPath(); ctx.ellipse(mx, my + 2, 3.8, 4.6, 0, 0, TAU); ctx.fill();
  } else if (p.mouth === 'flat') ink(ctx, [[mx - 6, my + 2], [mx + 6, my + 2]], { w: 2.6, seed: k + 17 });
  else if (p.mouth === 'wobble') ink(ctx, [[mx - 8, my + 3], [mx - 3, my], [mx + 2, my + 3], [mx + 7, my]], { w: 2.4, seed: k + 18, perSeg: 5 });

  // hat
  if (p.hatStyle === 'beanie') {
    const hat = [];
    for (let i = 0; i <= 16; i++) { const a = Math.PI + (i / 16) * Math.PI; hat.push([Math.cos(a) * 37, -8 + Math.sin(a) * 36]); }
    cut(ctx, roughen(hat, 0.8, k + 19, 7), { paper: p.hat, depth: 0.7, shade: true });
    cut(ctx, roughen([[-39, -16], [39, -16], [39, -4], [-39, -4]], 0.8, k + 20, 7), { paper: p.hat, depth: 0.7 });
    ink(ctx, [[-30, -10], [30, -10]], { w: 1.8, alpha: 0.35, seed: k + 21, boil: 0.5 });
    const bob = Math.sin(Frame.st * 7 + p.seed) * 1.5;
    cut(ctx, roughen(circlePts(4 + bob, -48, 11, 10, 16), 1.6, k + 22, 4), { paper: p.pom, depth: 0.7 });
  } else if (p.hatStyle === 'bow') {
    cut(ctx, [[-4, -34], [-28, -48], [-26, -26]], { paper: p.hat, depth: 0.6 });
    cut(ctx, [[4, -34], [28, -48], [26, -26]], { paper: p.hat, depth: 0.6 });
    cut(ctx, circlePts(0, -34, 7, 7, 12), { paper: p.pom, depth: 0.6 });
  } else if (p.hatStyle === 'tuft') {
    ink(ctx, [[-4, -33], [-10, -52], [2, -44], [6, -58]], { w: 5, seed: k + 23 });
  }
  ctx.restore();
  ctx.restore();

  return {
    handF: pipToWorld(p, handF[0], handF[1] + p.bob),
    handB: pipToWorld(p, handB[0], handB[1] + p.bob),
    head: pipToWorld(p, 0, headY + p.bob),
  };
}
