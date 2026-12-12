"""Synth sound-effect library for the evidence-board shorts.
Base kit (slap, whoosh, paper_rip, verb...) comes from the main film's mixer (tools/mix.py at the project root)."""
import importlib.util

import numpy as np

from common import PROJECT

_spec = importlib.util.spec_from_file_location("kit", PROJECT / "legacy" / "original-film" / "tools" / "mix.py")
kit = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(kit)
SR, t_axis, band, lowpass, highpass, norm, db = kit.SR, kit.t_axis, kit.band, kit.lowpass, kit.highpass, kit.norm, kit.db
verb, IR_ROOM, IR_HALL, envelope = kit.verb, kit.IR_ROOM, kit.IR_HALL, kit.envelope
paper_rip, slap, thud, whoosh = kit.paper_rip, kit.slap, kit.thud, kit.whoosh
RNG = np.random.default_rng(21)


def stamp_sfx(weight=1.0):
    t = t_axis(0.35)
    body = np.sin(2 * np.pi * (95 - 40 * np.minimum(1, t / 0.08)) * t) * np.exp(-t / 0.06) * weight
    smack = band(RNG.standard_normal(len(t)), 300, 2800) * np.exp(-t / 0.02)
    wood = np.sin(2 * np.pi * 420 * t) * np.exp(-t / 0.03) * 0.25
    return norm(body + smack + wood, 0.95)


def pin_click():
    t = t_axis(0.08)
    return norm(band(RNG.standard_normal(len(t)), 2500, 9000) * np.exp(-t / 0.006) + np.sin(2 * np.pi * 3100 * t) * np.exp(-t / 0.01) * 0.4, 0.7)


def string_zip(d=0.45):
    t = t_axis(d)
    n = RNG.standard_normal(len(t))
    out = np.zeros(len(t))
    L = len(t) // 16
    for b in range(16):
        c = 900 + 2600 * b / 15
        seg = slice(b * L, (b + 1) * L if b < 15 else len(t))
        out[seg] = band(n, c * 0.7, c * 1.4)[seg]
    return norm(out * np.sin(np.pi * t / d) ** 0.7, 0.6)


def typewriter(d, seed=0):
    r = np.random.default_rng(seed)
    out = np.zeros(int(SR * d) + SR // 5)
    tt = 0.0
    while tt < d:
        click = t_axis(0.05)
        k = band(r.standard_normal(len(click)), 1200, 7000) * np.exp(-click / 0.007)
        k += np.sin(2 * np.pi * r.uniform(180, 260) * click) * np.exp(-click / 0.015) * 0.6
        s = int(tt * SR)
        out[s:s + len(k)] += k * r.uniform(0.6, 1.0)
        tt += r.uniform(0.055, 0.1)
    return norm(out, 0.7)


def marker(d, seed=0):
    r = np.random.default_rng(seed)
    t = t_axis(d)
    squeak = np.sin(2 * np.pi * np.cumsum(2300 + 500 * np.sin(2 * np.pi * r.uniform(3, 6) * t)) / SR) * 0.25
    felt = band(r.standard_normal(len(t)), 1500, 6000)
    env = np.minimum(1, t / 0.03) * np.minimum(1, (d - t) / 0.05)
    return norm((felt + squeak) * env * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 5 * t))), 0.6)


def printer_jam():
    t = t_axis(0.9)
    motor = np.sign(np.sin(2 * np.pi * 110 * t)) * 0.3 + np.sin(2 * np.pi * 220 * t) * 0.3
    stutter = (np.sin(2 * np.pi * 14 * t) > 0).astype(float)
    grind = band(RNG.standard_normal(len(t)), 400, 3000) * stutter
    env = np.minimum(1, t / 0.02) * np.exp(-np.maximum(0, t - 0.45) / 0.12)
    beeps = np.zeros(len(t))
    for k in range(3):
        s = int((0.45 + k * 0.14) * SR)
        L = int(0.08 * SR)
        beeps[s:s + L] += np.sign(np.sin(2 * np.pi * 1250 * t[:L])) * 0.25
    return norm(lowpass((motor + grind) * env, 5000) + beeps, 0.8)


def glitch():
    t = t_axis(0.25)
    x = RNG.standard_normal(len(t))
    x = np.repeat(x[::60], 60)[: len(t)]  # sample-and-hold "bitcrush"
    gate = (np.sin(2 * np.pi * 38 * t) > -0.2).astype(float)
    return norm(band(x, 300, 6000) * gate * np.exp(-t / 0.1), 0.7)


def chips():
    out = np.zeros(int(SR * 0.7))
    for _ in range(14):
        t = t_axis(0.06)
        f = RNG.uniform(2500, 5200)
        k = np.sin(2 * np.pi * f * t) * np.exp(-t / 0.012) + band(RNG.standard_normal(len(t)), 2000, 8000) * np.exp(-t / 0.004)
        s = int(RNG.uniform(0, 0.55) * SR)
        out[s:s + len(k)] += k * RNG.uniform(0.4, 1.0)
    return norm(out, 0.7)


def foghorn():
    t = t_axis(1.4)
    f = 98 + 2 * np.sin(2 * np.pi * 0.7 * t)
    saw = sum(np.sin(2 * np.pi * f * h * t) / h for h in range(1, 12))
    env = np.minimum(1, t / 0.12) * np.minimum(1, (1.4 - t) / 0.4)
    return norm(lowpass(saw * env, 900), 0.8)


def boom():
    t = t_axis(1.2)
    f = 60 * np.exp(-t / 0.4) + 32
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.35)
    click = band(RNG.standard_normal(len(t)), 800, 5000) * np.exp(-t / 0.01) * 0.4
    return norm(x + click, 0.95)


def riser(d=1.3):
    t = t_axis(d)
    w = whoosh(d, 200, 6000)
    tone = np.sin(2 * np.pi * np.cumsum(200 + 900 * (t / d) ** 2) / SR) * (t / d) ** 2 * 0.3
    return norm(w + tone, 0.8)


def denied_buzz():
    t = t_axis(0.35)
    x = np.sign(np.sin(2 * np.pi * 150 * t)) * 0.5 + np.sign(np.sin(2 * np.pi * 153 * t)) * 0.5
    env = np.minimum(1, t / 0.01) * np.minimum(1, (0.35 - t) / 0.05)
    return norm(lowpass(x * env, 2500), 0.7)


def vibrate(pulses=2):
    """Phone buzz: a buzzy ~170 Hz motor with a table rattle, in short pulses."""
    on, off = 0.2, 0.09
    out = np.zeros(int(SR * (pulses * (on + off) + 0.1)))
    for p in range(pulses):
        t = t_axis(on)
        motor = np.sign(np.sin(2 * np.pi * 172 * t)) * 0.5 + np.sin(2 * np.pi * 344 * t) * 0.3
        rattle = band(RNG.standard_normal(len(t)), 900, 4000) * (np.sin(2 * np.pi * 172 * t) > 0.6) * 0.35
        env = np.minimum(1, t / 0.015) * np.minimum(1, (on - t) / 0.03)
        s = int(p * (on + off) * SR)
        out[s:s + len(t)] += lowpass(motor + rattle, 3000) * env
    return norm(out, 0.8)


# ---------- ambience beds (stereo, any length). Used when no recording exists in engine/assets/ambience/ ----------

def _st(fn, n, seed):
    """Decorrelated stereo: the same recipe with different noise per channel."""
    return np.stack([fn(n, np.random.default_rng(seed)), fn(n, np.random.default_rng(seed + 101))])


def _slow(n, r, rate=0.2, depth=0.5):
    """Smooth random modulation 1 +/- depth, changing about `rate` times a second."""
    k = max(4, int(n / SR * rate) + 4)
    pts = r.uniform(-1, 1, k)
    return 1 + depth * np.interp(np.linspace(0, k - 3, n), np.arange(k), pts)


def amb_rain(n, seed=1):
    def one(n, r):
        bed = band(r.standard_normal(n), 500, 9000) * 0.35 * _slow(n, r, 0.15, 0.15)
        drops = np.zeros(n)
        for s in r.integers(0, n, int(n / SR * 260)):
            L = int(SR * r.uniform(0.004, 0.02))
            e = min(n, s + L); drops[s:e] += r.uniform(0.2, 1.0) * np.exp(-np.arange(e - s) / (L / 4))
        return bed + band(drops * r.choice([-1, 1], n), 1500, 7000) * 0.6
    return norm(_st(one, n, seed), 0.8)


def amb_wind(n, seed=2):
    def one(n, r):
        base = lowpass(r.standard_normal(n), 500) * _slow(n, r, 0.25, 0.6)
        whistle = band(r.standard_normal(n), 700, 1400) * 0.15 * np.clip(_slow(n, r, 0.1, 1.0) - 1, 0, None)
        return base + whistle
    return norm(_st(one, n, seed), 0.8)


def amb_city(n, seed=3):
    def one(n, r):
        rumble = lowpass(r.standard_normal(n), 180) * 0.8 * _slow(n, r, 0.1, 0.2)
        hiss = band(r.standard_normal(n), 300, 3000) * 0.12
        cars = np.zeros(n)
        t = 0.0
        while t < n / SR:  # distant cars swelling past
            d = r.uniform(2.5, 5.0); s, L = int(t * SR), int(d * SR)
            env = np.sin(np.linspace(0, np.pi, L)) ** 2
            seg = band(r.standard_normal(L), 150, 1200) * env * r.uniform(0.3, 0.8)
            e = min(n, s + L); cars[s:e] += seg[: e - s]
            t += r.uniform(1.5, 4.0)
        birds = np.zeros(n)
        for s in r.integers(0, n, max(1, int(n / SR / 3))):  # the odd evening bird
            L = int(0.09 * SR); tt = np.arange(L) / SR
            chirp = np.sin(2 * np.pi * np.cumsum(3500 + 1500 * np.sin(np.pi * tt / 0.09)) / SR) * np.sin(np.pi * tt / 0.09)
            e = min(n, s + L); birds[s:e] += chirp[: e - s] * 0.08
        return rumble + hiss + cars + birds
    return norm(_st(one, n, seed), 0.8)


def amb_cabin(n, seed=4):
    def one(n, r):
        roar = lowpass(r.standard_normal(n), 350) * 1.0 + band(r.standard_normal(n), 2000, 6000) * 0.08
        hum = np.sin(2 * np.pi * 118 * np.arange(n) / SR) * 0.06
        return roar * _slow(n, r, 0.05, 0.08) + hum
    return norm(_st(one, n, seed), 0.8)


def amb_tunnel(n, seed=5):
    def one(n, r):
        return band(r.standard_normal(n), 120, 2500) * _slow(n, r, 0.3, 0.12) + lowpass(r.standard_normal(n), 90) * 0.6
    return norm(_st(one, n, seed), 0.8)


def amb_room(n, seed=6):
    def one(n, r):
        return band(r.standard_normal(n), 200, 4000) * 0.3 + lowpass(r.standard_normal(n), 120) * 0.4
    return norm(_st(one, n, seed), 0.6)


AMBIENCE = {"rain": amb_rain, "wind": amb_wind, "city": amb_city, "cabin": amb_cabin, "tunnel": amb_tunnel, "room": amb_room}
