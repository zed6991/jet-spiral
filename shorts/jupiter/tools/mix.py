"""Sound design + mix for the Jupiter Heist short (reuses the synth kit from the main film's mixer)."""
import importlib.util
import json
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parent.parent
_spec = importlib.util.spec_from_file_location("kit", ROOT.parent.parent / "tools" / "mix.py")
kit = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(kit)
from_kit = ("SR", "t_axis", "band", "lowpass", "highpass", "norm", "db", "verb", "IR_ROOM", "IR_HALL", "paper_rip", "slap",
            "thud", "plink", "pop", "whoosh", "scribble", "tape_sfx", "flick", "envelope")
globals().update({k: getattr(kit, k) for k in from_kit})

DUR = 39.0
N = int(SR * DUR)
VO_OFFSET = 0.15
RNG = np.random.default_rng(21)
MUSIC_CUT = 33.6        # stop the groove just before a downbeat
MUSIC_JUMP = 10.83      # after the cut, play music at t + JUMP so its big hit lands on CASE CLOSED (37.62)


# ---------------- extra effects for the evidence board ----------------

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


class Bus:
    def __init__(self):
        self.buf = np.zeros((2, N + SR * 4))

    def add(self, x, at, gain_db=0.0, pan=0.0):
        if x.ndim == 1:
            left, right = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
            x = np.stack([x * left * 1.414, x * right * 1.414])
        s = int(at * SR)
        e = min(s + x.shape[1], self.buf.shape[1])
        if e > s:
            self.buf[:, s:e] += x[:, : e - s] * db(gain_db)


def build_sfx():
    fx = Bus()
    # hook: ransom slaps on each word
    for at, g in [(0.25, -12), (0.65, -15), (0.81, -16), (0.89, -15), (2.05, -17), (2.21, -18), (2.29, -17), (2.61, -17), (3.01, -13), (3.31, -14), (3.69, -13)]:
        fx.add(slap(), at, g, pan=RNG.uniform(-0.3, 0.3))
    fx.add(slap(1.2), 1.27, -10)
    fx.add(boom(), 1.27, -10)
    fx.add(whoosh(0.35, 3000, 400, rise=False), 2.88, -20)
    fx.add(stamp_sfx(1.2), 4.05, -9)
    fx.add(riser(0.5), 4.1, -20)
    fx.add(whoosh(0.5, 300, 3000), 4.45, -16)
    # case file
    fx.add(paper_rip(0.25) * 0.5, 4.6, -22)
    fx.add(stamp_sfx(), 4.98, -11)
    fx.add(glitch(), 6.32, -16, pan=0.3)
    fx.add(lowpass(printer_jam(), 2400), 6.8, -19, pan=0.35)
    fx.add(stamp_sfx(), 7.05, -13, pan=0.3)
    fx.add(pin_click(), 7.62, -16, pan=-0.2)
    fx.add(string_zip(0.6), 8.78, -20)
    # the orders
    fx.add(whoosh(0.4, 400, 3000), 10.1, -18)
    for i in range(12):
        fx.add(flick(), 10.53 + i * 0.055, -22 - RNG.uniform(0, 4), pan=RNG.uniform(-0.5, 0.5))
    fx.add(slap(0.8), 11.22, -18, pan=-0.4)
    fx.add(pin_click(), 12.56, -16, pan=0.4)
    fx.add(string_zip(0.5), 12.64, -21, pan=0.2)
    fx.add(marker(0.7, 1), 13.53, -22)
    fx.add(typewriter(0.5, 1), 14.28, -22)
    fx.add(whoosh(0.35, 400, 3000), 15.68, -19)
    for i in range(5):
        fx.add(stamp_sfx(0.6), 16.07 + i * 0.14, -17, pan=-0.2 + i * 0.1)
    fx.add(whoosh(0.4, 400, 3000), 16.85, -18)
    fx.add(string_zip(0.6), 16.83, -21, pan=-0.3)
    fx.add(pin_click(), 16.9, -16, pan=-0.3)
    fx.add(lowpass(chips(), 6500), 17.0, -20, pan=-0.3)
    fx.add(whoosh(0.9, 2500, 7000, rise=False) * 0.7, 17.67, -21, pan=-0.2)
    fx.add(slap(0.8), 17.7, -18, pan=0.3)
    # mistake one
    fx.add(whoosh(0.35, 400, 3000), 19.35, -19)
    fx.add(slap(), 19.68, -14, pan=0.2)
    fx.add(whoosh(0.5, 400, 3000), 20.9, -19)
    fx.add(string_zip(0.7), 21.21, -21, pan=0.3)
    fx.add(stamp_sfx(0.7), 21.97, -13, pan=0.3)
    fx.add(marker(0.45, 2), 23.15, -21, pan=0.3)
    fx.add(whoosh(0.45, 400, 3000), 23.0, -19)
    fx.add(pin_click(), 23.47, -16, pan=0.4)
    fx.add(highpass(foghorn()[: int(0.9 * SR)] * np.linspace(1, 0, int(0.9 * SR)) ** 1.5, 120, 3), 23.55, -22, pan=0.4)
    fx.add(stamp_sfx(1.1), 24.84, -10, pan=0.3)
    fx.add(slap(0.8), 25.97, -17)
    fx.add(stamp_sfx(1.2), 26.42, -9)
    # mistake two
    fx.add(whoosh(0.4, 400, 3000), 27.1, -19)
    fx.add(slap(), 27.26, -14, pan=0.3)
    fx.add(pin_click(), 28.13, -16)
    fx.add(string_zip(0.7), 28.16, -21)
    fx.add(typewriter(1.7, 2), 28.26, -21)
    fx.add(marker(0.45, 3), 30.32, -19)
    fx.add(marker(0.25, 4), 30.67, -22, pan=0.3)
    fx.add(stamp_sfx(), 31.66, -11, pan=0.2)
    fx.add(stamp_sfx(1.1), 32.96, -10)
    # payoff
    fx.add(riser(1.2), 33.35, -15)
    fx.add(slap(), 33.8, -14)
    fx.add(slap(1.2), 34.18, -12)
    fx.add(boom(), 34.18, -14)
    fx.add(stamp_sfx(1.2), 35.89, -10)
    for i, at in enumerate([36.31, 37.17]):
        fx.add(plink([1174.66, 1760.0][i], 1.0), at, -22)
    fx.add(stamp_sfx(1.3), 37.63, -5)
    fx.add(boom(), 37.63, -4)
    fx.add(verb(slap(1.2), IR_HALL, 0.5), 37.63, -9)
    return fx


def process_vo():
    tmp = ROOT / "audio" / "vo_proc.wav"
    chain = ("highpass=f=70,equalizer=f=250:t=q:w=1.0:g=-1.5,equalizer=f=3000:t=q:w=1.2:g=2.5,"
             "equalizer=f=9500:t=h:w=0.7:g=1.5,acompressor=threshold=-20dB:ratio=3.5:attack=5:release=80:makeup=3.5,"
             "alimiter=limit=0.9")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(ROOT / "audio" / "vo.wav"), "-af", chain, "-ar", str(SR), "-ac", "1", str(tmp)], check=True)
    vo, _ = sf.read(tmp)
    return vo


def load_music():
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(ROOT / "audio" / "music" / "pro1.mp3"), "-ar", str(SR), "-ac", "2",
                          "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).T.astype(np.float64)


def main():
    L = N + SR * 4
    vo = process_vo()
    vo_track = np.zeros(L)
    s = int(VO_OFFSET * SR)
    vo_track[s:s + len(vo)] = vo
    vo_st = verb(vo_track, IR_ROOM, 0.04)[:, :L]

    src = load_music()
    mus = np.zeros((2, L))
    cut = int(MUSIC_CUT * SR)
    mus[:, :cut] = src[:, :cut]
    fade = int(0.06 * SR)
    mus[:, cut - fade:cut] *= np.linspace(1, 0, fade)
    j0 = int((MUSIC_CUT + MUSIC_JUMP) * SR)
    tail = src[:, j0:j0 + (L - cut)]
    mus[:, cut:cut + tail.shape[1]] = tail
    env = envelope(vo_track)
    thr = 0.02
    duck = db(-7.5 * np.clip(env / thr, 0, 1) ** 0.7)
    tt = np.arange(L) / SR
    # no ducking once the narration is done: let the final hit land at full size
    free = np.interp(tt, [37.5, 37.58], [0.0, 1.0])
    mus *= duck * (1 - free) + free
    mus *= db(np.interp(tt, [37.5, 37.58], [0.0, 7.0]))[None, :]
    mus *= np.interp(tt, [38.2, 39.0], [1.0, 0.0])[None, :] ** 1.3

    fx = build_sfx().buf * db(-3.5 * np.clip(env / thr, 0, 1))
    fx_wet = verb(fx.mean(axis=0), IR_ROOM, 0.15)[:, :L]
    fx = fx * 0.9 + fx_wet * 0.4

    mix = (vo_st * db(0.0) + mus * db(-10.0) + fx * db(-1.0))[:, :N]
    tail_n = int(0.35 * SR)
    mix[:, -tail_n:] *= np.linspace(1, 0, tail_n) ** 2
    pre = ROOT / "audio" / "mix_pre.wav"
    sf.write(pre, (norm(mix, 0.9)).T, SR, subtype="FLOAT")

    out = ROOT / "web" / "assets" / "audio" / "mix.wav"
    out.parent.mkdir(parents=True, exist_ok=True)
    stats = subprocess.run(["ffmpeg", "-v", "info", "-i", str(pre), "-af", "loudnorm=I=-14:TP=-1.2:LRA=9:print_format=json",
                            "-f", "null", "-"], capture_output=True, text=True).stderr
    js = json.loads(stats[stats.rindex("{"):stats.rindex("}") + 1])
    ln = (f"loudnorm=I=-14:TP=-1.2:LRA=9:measured_I={js['input_i']}:measured_TP={js['input_tp']}:"
          f"measured_LRA={js['input_lra']}:measured_thresh={js['input_thresh']}:offset={js['target_offset']}:linear=true")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(pre), "-af", ln, "-ar", str(SR), "-c:a", "pcm_s16le", str(out)], check=True)
    print("measured:", js["input_i"], "LUFS ->", out)


if __name__ == "__main__":
    main()
