// Core helpers: seeded randomness, noise, easing, timing. Everything is deterministic
// so any frame can be rendered in isolation (required for offline export).
'use strict';

const W = window.STAGE_W || 1080;   // a style page may set STAGE_W/H before loading core.js
const H = window.STAGE_H || 1920;
const FPS = parseInt(new URLSearchParams(location.search).get('fps') || '30', 10);  // short.json "fps" (render.js passes it)
let DURATION = 30;     // set from the short's spec at load
const BOIL_FPS = 10;   // ink line "boil" rate
const STEP_FPS = 15;   // stop-motion rate for puppet/cutout motion ("on twos")

function hash(n) {
  let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
  x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function strSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

// 1D value noise with smooth interpolation, returns -1..1
function noise1(x, seed = 0) {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  const a = hash(i * 374761 + seed * 668265) * 2 - 1;
  const b = hash((i + 1) * 374761 + seed * 668265) * 2 - 1;
  return a + (b - a) * u;
}

function fbm1(x, seed = 0, oct = 4) {
  let v = 0, amp = 0.5, fr = 1;
  for (let o = 0; o < oct; o++) { v += amp * noise1(x * fr, seed + o * 17); amp *= 0.5; fr *= 2.03; }
  return v;
}

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const inv = (a, b, v) => clamp((v - a) / (b - a));
const TAU = Math.PI * 2;

const ease = {
  lin: (t) => t,
  inOut: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  out: (t) => 1 - Math.pow(1 - t, 3),
  in: (t) => t * t * t,
  outQuint: (t) => 1 - Math.pow(1 - t, 5),
  inOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  back: (t, s = 1.70158) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2),
  elastic: (t) => (t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (TAU / 3)) + 1),
};

// progress of t through [a, b] with easing
function prog(t, a, b, fn = ease.inOut) {
  const p = inv(a, b, t);
  return p <= 0 ? 0 : p >= 1 ? 1 : fn(p);
}

// quantise time to stop-motion steps
function stepT(t, fps = STEP_FPS) { return Math.floor(t * fps + 1e-6) / fps; }
function boilSeed(t) { return Math.floor(t * BOIL_FPS + 1e-6); }

// spring-like pop in: 0 -> overshoot -> 1
function pop(t, start, dur = 0.35) {
  const p = inv(start, start + dur, t);
  return p <= 0 ? 0 : p >= 1 ? 1 : ease.back(p, 2.2);
}

// shared per-frame state
const Frame = { t: 0, st: 0, boil: 0 };
