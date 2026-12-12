"""Sound design + final mix.

Synthesises every sound effect procedurally (paper, ink, bells tuned to the score's D major),
processes the narration, ducks the Lyria score under the voice, builds a proper musical ending
and masters to YouTube loudness (-14 LUFS, -1 dBTP).
"""
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy import signal

ROOT = Path(__file__).resolve().parent.parent
SR = 48000
DUR = 30.0
VO_OFFSET = 0.9
N = int(SR * DUR)
RNG = np.random.default_rng(7)

# D major pentatonic, octave 6/7 for sparkles
PENTA = [1174.66, 1318.51, 1479.98, 1760.0, 1975.53, 2349.32, 2637.02, 2959.96]


# ---------------- helpers ----------------

def t_axis(d):
    return np.arange(int(SR * d)) / SR


def band(x, lo, hi, order=2):
    sos = signal.butter(order, [lo, hi], btype="band", fs=SR, output="sos")
    return signal.sosfilt(sos, x)


def lowpass(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, btype="low", fs=SR, output="sos"), x)


def highpass(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, btype="high", fs=SR, output="sos"), x)


def norm(x, peak=1.0):
    m = np.max(np.abs(x)) or 1.0
    return x / m * peak


def db(v):
    return 10 ** (v / 20)


def reverb_ir(seconds=2.2, decay=3.2, bright=6000, seed=3):
    r = np.random.default_rng(seed)
    t = t_axis(seconds)
    ir = r.standard_normal((2, len(t))) * np.exp(-decay * t)
    ir = np.stack([lowpass(ch, bright) for ch in ir])
    ir[:, : int(0.012 * SR)] *= np.linspace(0, 1, int(0.012 * SR))
    return ir / np.sqrt(np.sum(ir ** 2, axis=1, keepdims=True))


IR_ROOM = reverb_ir(0.9, 6.0, 5000, 1)
IR_HALL = reverb_ir(2.8, 2.2, 7000, 2)


def verb(mono, ir, wet):
    out = np.stack([signal.fftconvolve(mono, ir[c])[: len(mono) + len(ir[c]) - 1] for c in range(2)])
    dry = np.stack([mono, mono])
    pad = out.shape[1] - dry.shape[1]
    dry = np.pad(dry, ((0, 0), (0, pad)))
    return dry * (1 - wet) + out * wet


# ---------------- sound effects ----------------

def paper_rip(d=0.5):
    t = t_axis(d)
    n = RNG.standard_normal(len(t))
    grains = np.zeros(len(t))
    idx = np.sort(RNG.integers(0, len(t), int(d * 900)))
    grains[idx] = RNG.uniform(0.2, 1.0, len(idx)) ** 2
    grains = np.convolve(grains, np.exp(-np.arange(int(0.004 * SR)) / (0.0012 * SR)), "same")
    crackle = band(n, 900, 7000) * (0.25 + grains * 3)
    body = band(n, 180, 900) * 0.5 * (0.5 + 0.5 * np.sin(2 * np.pi * 23 * t + RNG.uniform(0, 6)))
    env = np.minimum(1, t / 0.02) * np.minimum(1, (d - t) / 0.08) * (0.7 + 0.3 * t / d)
    return norm((crackle + body) * env, 0.9)


def slap(bright=1.0):
    t = t_axis(0.18)
    n = RNG.standard_normal(len(t))
    snap = band(n, 350, 2400 * bright) * (np.exp(-t / 0.022) * np.minimum(1, t / 0.0025))
    thump = np.sin(2 * np.pi * (160 - 60 * t / 0.18) * t) * np.exp(-t / 0.03) * 0.5
    return norm(snap + thump, 0.9)


def thud():
    t = t_axis(0.3)
    f = 95 - 35 * np.minimum(1, t / 0.12)
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.07)
    n = lowpass(RNG.standard_normal(len(t)), 900) * np.exp(-t / 0.03) * 0.8
    cover = band(RNG.standard_normal(len(t)), 1500, 5000) * np.exp(-t / 0.012) * 0.3
    return highpass(norm(tone * 0.6 + n + cover * 1.5, 0.95), 90, 3)


def plink(freq, d=1.2, bright=1.0):
    t = t_axis(d)
    partials = [(1, 1.0, 0.9), (2.76, 0.35 * bright, 0.35), (5.4, 0.18 * bright, 0.15), (8.93, 0.08 * bright, 0.07)]
    x = sum(a * np.sin(2 * np.pi * freq * m * t) * np.exp(-t / dec) for m, a, dec in partials)
    x *= np.minimum(1, t / 0.002)
    return norm(x, 0.8)


def pop():
    t = t_axis(0.09)
    f = 900 * np.exp(-t / 0.03) + 380
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.025)
    return norm(x, 0.8)


def whoosh(d=0.9, lo=300, hi=3500, rise=True):
    t = t_axis(d)
    n = RNG.standard_normal(len(t))
    out = np.zeros(len(t))
    blocks = 40
    L = len(t) // blocks
    for b in range(blocks):
        u = b / (blocks - 1)
        c = lo * (hi / lo) ** (u if rise else 1 - u)
        seg = slice(b * L, (b + 1) * L if b < blocks - 1 else len(t))
        out[seg] = band(n, c * 0.6, min(c * 1.6, 20000))[seg]
    env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.5
    return norm(out * env, 0.8)


def scribble(d, rate=10.0, seed=0):
    r = np.random.default_rng(seed)
    t = t_axis(d)
    n = band(r.standard_normal(len(t)), 2200, 8000)
    phase = np.cumsum(rate * (1 + 0.35 * np.sin(2 * np.pi * 1.3 * t + r.uniform(0, 6)))) / SR
    strokes = np.clip(np.sin(2 * np.pi * phase), 0, 1) ** 0.6
    grit = 0.6 + 0.4 * r.random(len(t))
    env = np.minimum(1, t / 0.03) * np.minimum(1, (d - t) / 0.05)
    return norm(n * strokes * grit * env, 0.8)


def tape_sfx():
    t = t_axis(0.16)
    n = band(RNG.standard_normal(len(t)), 1500, 9000)
    crackle = (RNG.random(len(t)) < 0.02).astype(float)
    return norm(n * np.exp(-t / 0.05) * (0.4 + crackle * 3), 0.7)


def clunk():
    # soft hollow wooden/tin 'tok' - fits the paper world better than metal
    t = t_axis(0.35)
    x = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t / dcy) for f, a, dcy in
            [(420, 1, 0.06), (1010, 0.35, 0.03), (1730, 0.12, 0.015)])
    click = band(RNG.standard_normal(len(t)), 600, 3000) * np.exp(-t / 0.004) * 0.5
    return norm(x + click, 0.8)


def flick():
    t = t_axis(0.07)
    return norm(band(RNG.standard_normal(len(t)), 1200, 7000) * np.exp(-t / 0.015), 0.7)


def cricket():
    t = t_axis(0.2)
    carrier = np.sin(2 * np.pi * 4400 * t) + 0.3 * np.sin(2 * np.pi * 8800 * t)
    gate = np.zeros(len(t))
    for k in range(3):
        s0 = int((0.012 + k * 0.042) * SR)
        L = int(0.026 * SR)
        gate[s0:s0 + L] = np.sin(np.linspace(0, np.pi, L)) ** 2
    return norm(carrier * gate, 0.6)


def bell_chord(notes, spread=0.045, d=3.2):
    total = np.zeros(int(SR * (d + spread * len(notes))))
    for i, f in enumerate(notes):
        x = plink(f, d, bright=0.8) * (1 - i * 0.08)
        # soft celesta body: add octave-down sine
        tt = t_axis(d)
        x += 0.35 * np.sin(2 * np.pi * f / 2 * tt) * np.exp(-tt / 1.4)
        s = int(i * spread * SR)
        total[s:s + len(x)] += x
    return norm(total, 0.9)


# ---------------- timeline ----------------

class Bus:
    def __init__(self):
        self.buf = np.zeros((2, N + SR * 4))

    def add(self, x, at, gain_db=0.0, pan=0.0):
        if x.ndim == 1:
            left, right = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
            x = np.stack([x * left * 1.414, x * right * 1.414])
        s = int(at * SR)
        e = min(s + x.shape[1], self.buf.shape[1])
        self.buf[:, s:e] += x[:, : e - s] * db(gain_db)


def build_sfx():
    fx = Bus()
    # rips
    fx.add(paper_rip(0.6), 0.42, -8)
    fx.add(paper_rip(0.5), 9.0, -10.5)
    fx.add(paper_rip(0.55), 25.28, -10)
    # stars appearing: gentle pentatonic plinks
    r = np.random.default_rng(11)
    for i, at in enumerate(np.linspace(1.75, 3.2, 9)):
        fx.add(plink(PENTA[int(r.integers(0, 6))], 0.9), at + r.uniform(-0.04, 0.04), -24 - r.uniform(0, 4), pan=r.uniform(-0.6, 0.6))
    fx.add(pop(), 4.24, -17, pan=-0.3)                 # tiny question mark
    fx.add(whoosh(1.2, 250, 4000), 4.7, -19)            # enormous
    for i, at in enumerate(np.linspace(4.95, 5.75, 9)):  # stars snap into the "?"
        fx.add(plink(PENTA[(i + 2) % len(PENTA)], 0.8), at, -26, pan=0.2 + 0.05 * i)
    for w in [6.96, 7.14, 7.46, 7.66, 8.04, 8.3]:        # title slaps
        fx.add(slap(), w + 0.02, -16.5, pan=RNG.uniform(-0.3, 0.3))
    fx.add(bell_chord([1174.66, 1479.98, 1760.0], 0.03, 1.6), 8.32, -26, pan=0.4)
    # books
    for at in [9.5, 9.71, 9.92, 10.13, 10.34]:
        fx.add(thud(), at + 0.06, -17)
    fx.add(whoosh(0.5, 1500, 6000), 9.85, -30, pan=0.4)  # pages fluttering away
    fx.add(tape_sfx(), 11.32, -20, pan=0.5)
    fx.add(pop(), 11.36, -20, pan=0.1)
    fx.add(pop(), 11.95, -21, pan=-0.3)
    fx.add(whoosh(0.45, 400, 2500, rise=False), 12.45, -18)  # sheet slides over
    # space
    fx.add(clunk(), 14.19, -21, pan=0.2)
    fx.add(whoosh(0.9, 2500, 7000, rise=False) * 0.6, 14.35, -30, pan=-0.2)   # moth flutters out
    fx.add(paper_rip(0.14), 15.98, -27, pan=-0.2)                        # card out of pocket
    fx.add(flick(), 16.22, -20)
    for at in [15.25, 15.58, 15.92]:
        fx.add(cricket(), at, -24 if at < 15.9 else -30, pan=0.5)
    fx.add(whoosh(1.1, 300, 2800), 16.35, -22)           # dive into the blank card
    # the page
    fx.add(scribble(1.0, 11, 1), 17.55, -25)
    fx.add(scribble(0.35, 12, 2), 18.72, -25)
    fx.add(scribble(0.4, 16, 3), 19.05, -20, pan=0.3)     # crossing out
    fx.add(scribble(0.3, 9, 4), 19.78, -25, pan=0.2)
    fx.add(slap(1.1), 20.43, -13)
    for i in range(8):
        fx.add(pop(), 20.47 + i * 0.05 + RNG.uniform(0, 0.03), -26.5, pan=RNG.uniform(-0.8, 0.8))
    for at, pan in [(21.38, -0.5), (22.64, 0.0), (23.8, 0.5)]:  # polaroids land
        fx.add(slap(0.8), at, -16, pan=pan)
        fx.add(tape_sfx(), at + 0.12, -22, pan=pan)
    fx.add(scribble(0.4, 12, 5), 21.62, -29, pan=-0.5)
    fx.add(scribble(0.4, 12, 6), 22.88, -29)
    fx.add(scribble(0.4, 12, 7), 24.04, -29, pan=0.5)
    fx.add(plink(PENTA[3], 0.8), 22.1, -25, pan=-0.5)
    fx.add(plink(PENTA[5], 0.8), 24.42, -25, pan=0.5)
    # finale
    fx.add(scribble(0.4, 9, 8), 25.85, -28)
    fx.add(scribble(0.75, 10, 9), 26.8, -28)
    fx.add(whoosh(0.7, 500, 5000), 27.5, -22, pan=0.3)
    for i, at in enumerate(np.linspace(27.55, 27.9, 5)):
        fx.add(plink(PENTA[i + 2], 0.6), at, -27, pan=0.2 + i * 0.08)
    fx.add(scribble(0.45, 12, 10), 27.85, -30)
    return fx


def process_vo():
    src = ROOT / "audio" / "vo.wav"
    tmp = ROOT / "audio" / "vo_proc.wav"
    chain = ("highpass=f=75,equalizer=f=220:t=q:w=1.0:g=-1.5,equalizer=f=3400:t=q:w=1.2:g=2.2,"
             "equalizer=f=9000:t=h:w=0.7:g=1.2,acompressor=threshold=-22dB:ratio=3:attack=6:release=90:makeup=3,"
             "alimiter=limit=0.89")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(src), "-af", chain, "-ar", str(SR), "-ac", "1", str(tmp)], check=True)
    vo, _ = sf.read(tmp)
    return vo


def load_music():
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(ROOT / "audio" / "music" / "m2.mp3"), "-ar", str(SR), "-ac", "2",
                          "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).T.astype(np.float64)


def envelope(x, attack=0.03, release=0.35):
    a = np.abs(x)
    win = int(0.02 * SR)
    rms = np.sqrt(np.convolve(a ** 2, np.ones(win) / win, "same"))
    out = np.zeros_like(rms)
    ca, cr = np.exp(-1 / (attack * SR)), np.exp(-1 / (release * SR))
    level = 0.0
    step = 64
    for i in range(0, len(rms), step):
        v = rms[i]
        c = ca if v > level else cr
        level = c * level + (1 - c) * v
        out[i:i + step] = level
    return out


def main():
    vo = process_vo()
    vo_track = np.zeros(N + SR * 4)
    s = int(VO_OFFSET * SR)
    vo_track[s:s + len(vo)] = vo
    vo_st = verb(vo_track, IR_ROOM, 0.06)[:, : N + SR * 4]

    music = load_music()
    mus = np.zeros((2, N + SR * 4))
    mus[:, : min(music.shape[1], mus.shape[1])] = music[:, : mus.shape[1]]
    # ducking under the voice (sidechain)
    env = envelope(vo_track)
    thr = 0.02
    duck_db = -8.5 * np.clip(env / thr, 0, 1) ** 0.7
    tt = np.arange(mus.shape[1]) / SR
    base_db = np.full_like(tt, -3.0)
    base_db += np.interp(tt, [0, 0.4, 1.2], [-12, -8, 0])  # ease in under the rip
    # musical ending: score fades 27.7-28.6 into the bell chord + reverb bloom
    fade = np.interp(tt, [27.5, 28.5], [1.0, 0.0])
    tail_src = mus[:, int(27.3 * SR):int(28.4 * SR)].mean(axis=0) * np.hanning(int(1.1 * SR))
    bloom = verb(tail_src, IR_HALL, 0.95) * 0.55
    mus = mus * db(base_db + duck_db) * fade
    bs = int(27.3 * SR)
    mus[:, bs:bs + bloom.shape[1]] += bloom[:, : mus.shape[1] - bs] * db(-6)

    fx = build_sfx()
    fx_st = fx.buf * db(-3.0 * np.clip(env / thr, 0, 1))  # SFX step aside for the voice
    fx_wet = verb(fx_st.mean(axis=0), IR_ROOM, 0.18)[:, : fx_st.shape[1]]
    fx_st = fx_st * 0.85 + fx_wet * 0.5

    chime = verb(bell_chord([587.33, 739.99, 880.0, 1174.66, 1479.98, 2349.32], 0.05, 1.9), IR_HALL, 0.3)
    end = Bus()
    end.add(chime, 27.93, -11.5)
    end.add(plink(2349.32, 1.0), 28.3, -25, pan=0.5)
    end.add(plink(2959.96, 1.0), 28.55, -27, pan=-0.4)

    mix = vo_st * db(-1.0) + mus * db(-9.0) + fx_st * db(-2.0) + end.buf
    mix = mix[:, :N]
    # gentle fade at the very end
    tail = int(1.2 * SR)  # exponential ring-out into silence by 30.0s
    mix[:, -tail:] *= (np.exp(-np.linspace(0, 6, tail)) - np.exp(-6)) / (1 - np.exp(-6))
    pre = ROOT / "audio" / "mix_pre.wav"
    sf.write(pre, (norm(mix, 0.9)).T, SR, subtype="FLOAT")

    out = ROOT / "web" / "assets" / "audio" / "mix.wav"
    out.parent.mkdir(parents=True, exist_ok=True)
    stats = subprocess.run(["ffmpeg", "-v", "info", "-i", str(pre), "-af", "loudnorm=I=-14:TP=-1.2:LRA=11:print_format=json",
                            "-f", "null", "-"], capture_output=True, text=True).stderr
    import json
    js = json.loads(stats[stats.rindex("{"):stats.rindex("}") + 1])
    ln = (f"loudnorm=I=-14:TP=-1.2:LRA=11:measured_I={js['input_i']}:measured_TP={js['input_tp']}:"
          f"measured_LRA={js['input_lra']}:measured_thresh={js['input_thresh']}:offset={js['target_offset']}:linear=true")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(pre), "-af", ln, "-ar", str(SR), "-c:a", "pcm_s16le", str(out)], check=True)
    print("measured:", js["input_i"], "LUFS ->", out)


if __name__ == "__main__":
    main()
