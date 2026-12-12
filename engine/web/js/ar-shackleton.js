// "The Expedition That Should Have Killed Everyone" (shorts/shackleton): map shots + the wreck dive.
// Photos and typewritten cards are plain data in short.json; maps are defined here by scene id.
'use strict';

const SG = [-36.5, -54.3], BESET = [-31.5, -76.6], SANK = [-52.4, -68.65], EI = [-55.1, -61.1], KHB = [-37.25, -54.13], STROM = [-36.75, -54.16];
const DRIFT = [BESET, [-38, -76.2], [-44, -75.2], [-48.5, -73.5], [-51, -71], SANK];
const VOYAGE = [SG, [-31, -58.5], [-27.5, -65], [-26.5, -71], [-28.5, -74.8], BESET];
const FLOE = [SANK, [-52.2, -66.5], [-53, -64.2], [-53.6, -62.6]];
const BOATS = [[-53.6, -62.6], [-54.2, -61.9], EI];
const CAIRD = [EI, [-51, -60], [-46, -58.4], [-41, -56.4], [-38.2, -54.7], KHB];
const CROSSING = [[-35, -77.8], [-25, -84], [0, -90], [140, -86], [166.7, -77.8]];
const POLE_VIEW = { lon: -30, lat: -88, scale: 1050 };

ARKIT.shots = {
  lost: {
    view: [{ t: 'No radio', lon: -52.4, lat: -68.65, scale: 5200 }, { t: 'they were', lon: -44, lat: -64, scale: 1150 }],
    marks: [{ kind: 'ring', lon: SANK[0], lat: SANK[1], at: 'No radio' }, { kind: 'q', lon: -40, lat: -71.5, at: 'Nobody' }],
    labels: [{ text: 'Weddell Sea', lon: -38, lat: -68, at: 'Nobody', dot: false, size: 54 }, { text: 'South America', lon: -66, lat: -52, at: 'knew', dot: false, size: 36 },
      { text: 'Antarctica', lon: -60, lat: -77, at: 'knew', dot: false, size: 48 }],
  },
  plan: {
    view: [{ t: 'cross Antarctica', ...POLE_VIEW }, { t: 'December', ...POLE_VIEW }, { t: 'Georgia', lon: -36, lat: -66, scale: 1650 }],
    routes: [
      { pts: CROSSING, draw: ['cross Antarctica', 'coast to coast'], label: 'planned crossing', ldx: -60, ldy: 50, dash: [4, 10], w: 6 },
      { pts: VOYAGE, draw: ['sailed', 'Weddell Sea'], ship: true, keepShip: true },
    ],
    labels: [{ text: 'South Pole', lon: 0, lat: -90, at: 'Antarctica', out: 'December', size: 40 },
      { text: 'South Georgia', lon: SG[0], lat: SG[1], at: 'South Georgia', size: 42 },
      { text: 'Weddell Sea', lon: -42, lat: -68, at: 'Weddell', dot: false, size: 50 }],
    ice: { at: 'freeze', max: 1 },
    marks: [{ kind: 'x', lon: BESET[0], lat: BESET[1], at: 'stuck fast' }],
    note: [{ text: 'TRAPPED, JANUARY 1915', at: 'stuck fast', red: true, y: 1430 }],
  },
  drift: {
    view: [{ t: 'In April', lon: -46, lat: -68, scale: 1900 }, { t: 'Elephant Island', lon: -53, lat: -64, scale: 2600 }],
    ice: { at: 'In April', out: 'broke apart', max: 1 },
    routes: [
      { pts: DRIFT, draw: ['In April'], color: INK, dash: [4, 9], w: 4 },
      { pts: FLOE, draw: ['In April', 'broke apart'], color: INK, dash: [4, 9], w: 4 },
      { pts: BOATS, draw: ['launched', 'reached'], ship: true, keepShip: true, shipScale: 0.9 },
    ],
    marks: [{ kind: 'x', lon: SANK[0], lat: SANK[1], at: 'In April' }],
    labels: [{ text: 'Endurance sank', lon: SANK[0], lat: SANK[1], at: 'In April', dot: false, dx: 30, dy: 50, size: 38 },
      { text: 'Elephant Island', lon: EI[0], lat: EI[1], at: 'Elephant Island', size: 48, dx: 18, dy: -18 }],
    note: [{ text: 'ice camp drifts north', at: 'finally', out: 'launched', y: 1430 }, { text: '3 lifeboats, 7 days at sea', at: 'rowed', red: true, y: 1430 }],
  },
  nobody: {
    view: [{ t: 'But nobody', lon: -55, lat: -61.2, scale: 9000 }, { t: 'insane', lon: -46, lat: -58, scale: 1900 }],
    marks: [{ kind: 'ring', lon: EI[0], lat: EI[1], at: 'But nobody' }],
    labels: [{ text: 'Elephant Island', lon: EI[0], lat: EI[1], at: 'But nobody', size: 46 }, { text: 'South Georgia', lon: SG[0], lat: SG[1], at: 'decision', size: 46 }],
    note: [{ text: 'no one would search here', at: 'look for them', red: true, y: 1430 }],
  },
  caird: {
    view: [{ t: 'About', lon: -46, lat: -58, scale: 1900 }, { t: 'sun', lon: -44, lat: -57.6, scale: 2100 }],
    routes: [{ pts: CAIRD, draw: ['About', 'Georgia#2'], ship: true, keepShip: true, label: '≈ 1,300 km', ldx: -40, ldy: 70, labelSize: 52 }],
    labels: [{ text: 'Elephant Island', lon: EI[0], lat: EI[1], at: 'About', size: 42, dx: -10, dy: 50 },
      { text: 'South Georgia', lon: SG[0], lat: SG[1], at: 'About', size: 42, dx: -150, dy: -30 }],
    marks: [{ kind: 'sun', lon: -51, lat: -58.4, at: 'handful' }, { kind: 'sun', lon: -46, lat: -56.6, at: 'glimpses' }, { kind: 'sun', lon: -41.5, lat: -55, at: 'of the sun' }],
    note: [{ text: 'navigation: a sextant and the sun', at: 'navigator', y: 1430 }],
  },
  sg: {
    view: [{ t: 'After about', lon: -39, lat: -54.8, scale: 6000 }, { t: 'wrong side', lon: -36.95, lat: -54.25, scale: 24000 }],
    routes: [{ pts: [[-39.5, -55.2], [-38.2, -54.6], KHB], draw: ['After about', 'hit the island'], ship: true, keepShip: true },
      { pts: [KHB, [-37.1, -54.22], [-36.95, -54.21], [-36.85, -54.18], STROM], draw: ['crossed', 'straight'], color: INK, dash: [3, 8], w: 6, label: '36 hours on foot', ldx: -150, ldy: 80, labelSize: 44 }],
    labels: [{ text: 'King Haakon Bay', lon: KHB[0], lat: KHB[1], at: 'hit the island', size: 36, dx: -40, dy: 50 },
      { text: 'Stromness whaling station', lon: STROM[0], lat: STROM[1], at: 'whaling', size: 36, dx: -420, dy: -30 }],
    note: [{ text: 'landed on the wrong side', at: 'wrong side', red: true, y: 1430, out: 'crossed' }, { text: 'screws in their boots for grip', at: 'screws', y: 1430 }],
  },
  failed: {
    view: [{ t: 'Shackleton never', ...POLE_VIEW, scale: 950 }, { t: 'failed', ...POLE_VIEW, scale: 1000 }],
    routes: [{ pts: CROSSING, draw: ['Shackleton never'], dash: [4, 10], w: 6 }],
    marks: [{ kind: 'x', lon: 0, lat: -90, at: 'crossed Antarctica' }],
    note: [{ text: 'PLANNED CROSSING: NEVER MADE', at: 'expedition', red: true, y: 1430 }],
  },
};

// the wreck: a depth plunge to 3,008 m
ARKIT.scenes.wreck = {
  draw(c, sc, t, lt) {
    const T = sc.T;
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#20282c'); g.addColorStop(0.2, '#0d1418'); g.addColorStop(1, '#030507'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const top = 300, floor = 1420, dk = ease.inOut(clamp(lt / 2.6)), depth = Math.round(3008 * dk);
    c.strokeStyle = 'rgba(233,220,192,0.55)'; c.lineWidth = 3; c.beginPath();
    for (let x = 0; x <= W; x += 10) c.lineTo(x, top + Math.sin(x * 0.03 + t * 2) * 5); c.stroke();
    setFont(c, 30, 'Special Elite'); c.fillStyle = 'rgba(233,220,192,0.6)'; c.textAlign = 'left';
    for (let m = 0; m <= 3000; m += 500) { const y = lerp(top, floor, m / 3008); c.fillRect(70, y, 30, 2); c.fillText(`${m} m`, 110, y + 10); }
    const py = lerp(top, floor - 40, dk);
    c.strokeStyle = 'rgba(233,220,192,0.35)'; c.setLineDash([6, 10]); c.beginPath(); c.moveTo(620, top); c.lineTo(620, py); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#e9dcc0'; c.beginPath(); c.arc(620, py, 9, 0, TAU); c.fill();
    shadowText(c, `${depth.toLocaleString('en-US')} m`, 640, 230, 110, { align: 'center' });
    // seabed + ship outline appear when the probe arrives
    const s = clamp((lt - 2.2) / 1.2);
    c.fillStyle = '#0a0d0e'; c.beginPath(); c.moveTo(0, floor); for (let x = 0; x <= W; x += 40) c.lineTo(x, floor + Math.sin(x * 0.013) * 18); c.lineTo(W, H); c.lineTo(0, H); c.fill();
    if (s > 0) {
      c.save(); c.globalAlpha = s; c.strokeStyle = '#d9cfae'; c.lineWidth = 4; c.translate(560, floor - 30);
      c.beginPath(); c.moveTo(-330, -40); c.quadraticCurveTo(-300, 40, -200, 50); c.lineTo(250, 50); c.quadraticCurveTo(320, 30, 340, -50); c.lineTo(-330, -40); c.stroke();
      c.beginPath(); c.moveTo(-330, -40); c.lineTo(340, -50); c.stroke();
      [[-150, -260], [40, -180], [200, -90]].forEach(([x, h]) => { c.beginPath(); c.moveTo(x, -45); c.lineTo(x + 20, h); c.stroke(); });
      const nm = clamp((t - T.name) / 0.6);
      if (nm > 0) { c.globalAlpha = s * nm; setFont(c, 40, 'DM Serif Display'); c.fillStyle = '#e9dcc0'; c.textAlign = 'center'; c.letterSpacing = '8px'; c.fillText('ENDURANCE', 260, 30); c.letterSpacing = '0px'; }
      c.restore();
    }
    const lab = (s2, at, y) => { const a = clamp((t - at) / 0.4); if (a > 0) { c.save(); c.globalAlpha = a; typed(c, s2, 90, y, t, at, { size: 46, color: '#e9dcc0', cps: 30 }); c.restore(); } };
    lab('FOUND, MARCH 2022', T.found, 1560 - 120);
    lab('UPRIGHT. ALMOST INTACT.', T.upright, 1560 - 50);
  },
  _sfx(sc, S) { const T = sc.T; S('riser', sc.T.at, { dur: 2.6, gain: -15 }); S('pin', T.upright, { gain: -13 }); },
};
const _wprep = (sc) => Object.assign(sc.T, { found: cue('explorers found'), upright: cue('Upright'), name: cue('Her name') });
ARKIT.sfx = () => { for (const sc of AR.scenes) if (sc.type === 'wreck') { _wprep(sc); ARKIT.scenes.wreck._sfx(sc, sfx); } };
