"""Sound design + mix for the AI-agent breach short (reuses the synth kit from the main film's mixer)."""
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

DUR = 37.5
N = int(SR * DUR)
VO_OFFSET = 0.15
RNG = np.random.default_rng(21)
MUSIC_START = 4.49      # track time at video 0, so the drop (track 15.40) lands on "The agent finds..." (10.91)
MUSIC_CUT = 33.86       # after the final question, jump...
MUSIC_JUMP_TO = 47.28   # ...to the second drop, so it hits on UNDER INQUIRY (33.9)
END_HIT = 33.9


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
    for at, g in [(0.15, -13), (0.39, -11), (0.61, -17), (0.77, -16), (0.99, -17), (1.19, -16), (1.77, -12),
                  (2.95, -15), (3.03, -15), (3.21, -10), (3.39, -12), (3.61, -17), (3.75, -16), (4.01, -15)]:
        fx.add(slap(), at, g, pan=RNG.uniform(-0.3, 0.3))
    fx.add(whoosh(0.35, 3000, 400, rise=False), 2.85, -20)
    fx.add(glitch(), 3.21, -17)
    fx.add(stamp_sfx(1.2), 4.05, -9)
    fx.add(boom(), 4.05, -13)
    fx.add(whoosh(0.5, 300, 3000), 4.35, -16)
    # case file
    fx.add(paper_rip(0.25) * 0.5, 4.5, -22)
    fx.add(stamp_sfx(), 5.1, -11)
    fx.add(whoosh(0.4, 400, 3000), 5.7, -18)
    fx.add(pin_click(), 5.85, -16, pan=0.3)
    fx.add(string_zip(0.5), 5.83, -21, pan=0.2)
    fx.add(typewriter(0.5, 1), 6.39, -22, pan=0.3)
    fx.add(typewriter(0.6, 2), 6.99, -22, pan=0.3)
    fx.add(typewriter(0.9, 3), 8.27, -22, pan=0.3)
    # portal
    fx.add(whoosh(0.4, 400, 3000), 8.6, -18)
    fx.add(pin_click(), 8.9, -16, pan=-0.3)
    fx.add(string_zip(0.5), 8.9, -21, pan=-0.2)
    fx.add(slap(1.1), 10.62, -12, pan=-0.2)
    fx.add(denied_buzz(), 10.64, -17, pan=-0.2)
    for i in range(6):
        fx.add(thud(), 10.78 + i * 0.05, -20, pan=-0.3 + i * 0.1)
    fx.add(marker(1.1, 4), 11.21, -18, pan=-0.2)
    fx.add(riser(0.9), 11.45, -20)
    fx.add(stamp_sfx(1.2), 12.35, -9, pan=-0.2)
    fx.add(glitch(), 12.37, -18, pan=-0.2)
    # PM quote
    fx.add(whoosh(0.4, 400, 3000), 12.5, -18)
    fx.add(pin_click(), 12.9, -16, pan=0.3)
    fx.add(marker(1.4, 5), 13.91, -23, pan=0.3)
    fx.add(marker(0.3, 6), 14.69, -19, pan=0.3)
    # records
    fx.add(whoosh(0.35, 400, 3000), 15.65, -19)
    fx.add(slap(0.8), 15.83, -17, pan=-0.3)
    fx.add(marker(0.4, 7), 17.57, -22, pan=-0.3)
    # timeline
    fx.add(whoosh(0.45, 400, 3000), 17.8, -18)
    fx.add(pin_click(), 17.93, -16, pan=-0.4)
    fx.add(paper_rip(0.2) * 0.5, 17.95, -22, pan=-0.4)
    fx.add(pin_click(), 18.84, -16)
    fx.add(marker(0.35, 8), 18.8, -23)
    fx.add(typewriter(1.0, 4), 19.62, -22)
    fx.add(whoosh(0.5, 400, 3000), 20.85, -20)
    fx.add(pin_click(), 20.88, -16, pan=0.4)
    fx.add(marker(0.35, 9), 20.85, -23, pan=0.4)
    fx.add(marker(0.9, 10), 21.94, -18)
    # email
    fx.add(whoosh(0.45, 400, 3000), 23.0, -18)
    fx.add(pin_click(), 23.73, -16, pan=-0.2)
    fx.add(typewriter(0.9, 5), 23.93, -21, pan=-0.2)
    fx.add(marker(0.4, 11), 24.47, -19, pan=-0.2)
    # statement (music breaks down here)
    fx.add(whoosh(0.45, 400, 3000), 25.3, -19)
    fx.add(slap(), 25.45, -14, pan=0.3)
    fx.add(typewriter(1.7, 6), 26.34, -20, pan=0.3)
    fx.add(marker(0.45, 12), 28.01, -18, pan=0.3)
    # finale
    fx.add(whoosh(1.0, 3000, 300, rise=False), 28.3, -19)
    for at, g in [(29.93, -15), (30.03, -17), (30.27, -14), (30.43, -15), (30.67, -10), (31.01, -15), (31.17, -17), (31.31, -11),
                  (31.61, -15), (32.03, -15), (32.33, -9), (32.57, -16), (32.87, -16), (33.01, -16), (33.23, -17), (33.43, -14)]:
        fx.add(slap(), at, g, pan=RNG.uniform(-0.3, 0.3))
    fx.add(boom(), 30.67, -17)
    fx.add(whoosh(0.3, 3000, 400, rise=False), 31.5, -19)
    fx.add(riser(0.9), 33.0, -16)
    fx.add(stamp_sfx(1.3), END_HIT, -5)
    fx.add(boom(), END_HIT, -5)
    fx.add(verb(slap(1.2), IR_HALL, 0.5), END_HIT, -10)
    fx.add(typewriter(0.9, 7), END_HIT + 0.4, -22)
    return fx


def denied_buzz():
    t = t_axis(0.35)
    x = np.sign(np.sin(2 * np.pi * 150 * t)) * 0.5 + np.sign(np.sin(2 * np.pi * 153 * t)) * 0.5
    env = np.minimum(1, t / 0.01) * np.minimum(1, (0.35 - t) / 0.05)
    return norm(lowpass(x * env, 2500), 0.7)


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
    s0 = int(MUSIC_START * SR)
    mus[:, :cut] = src[:, s0:s0 + cut]
    fade = int(0.06 * SR)
    mus[:, :fade] *= np.linspace(0, 1, fade)
    mus[:, cut - fade:cut] *= np.linspace(1, 0, fade)
    j0 = int(MUSIC_JUMP_TO * SR) - (int(END_HIT * SR) - cut)
    tail = src[:, j0:j0 + (L - cut)]
    mus[:, cut:cut + tail.shape[1]] = tail
    env = envelope(vo_track)
    thr = 0.02
    duck = db(-7.5 * np.clip(env / thr, 0, 1) ** 0.7)
    tt = np.arange(L) / SR
    # no ducking once the narration is done: let the final hit land at full size
    free = np.interp(tt, [END_HIT - 0.1, END_HIT], [0.0, 1.0])
    mus *= duck * (1 - free) + free
    mus *= db(np.interp(tt, [END_HIT - 0.1, END_HIT], [0.0, 5.0]))[None, :]
    mus *= np.interp(tt, [DUR - 1.6, DUR], [1.0, 0.0])[None, :] ** 1.3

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
