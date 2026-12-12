"""Sound design + mix, driven by audio/events.json (from tools/events.js) and short.json.
Usage: python tools/mix.py <shortDir>  -> audio/mix.wav at -14 LUFS

Music: the track's drops are detected automatically. The first drop is aligned to short.json music.drop
(a narration cue, resolved by events.js); if a later drop exists, the music jumps to it on the final hit."""
import json
import subprocess

import numpy as np
import soundfile as sf

from common import VO_OFFSET, load_spec, short_dir
from sfx import (IR_HALL, IR_ROOM, SR, boom, db, denied_buzz, envelope, glitch, marker, norm, paper_rip, pin_click,
                 riser, slap, stamp_sfx, string_zip, thud, typewriter, verb, vibrate, whoosh, AMBIENCE)

DROP_RISE_DB = 8.0     # energy jump that counts as a "drop"
MUSIC_BED_DB = -10.0
DUCK_DB = -7.5


SFX_LIB = __import__("pathlib").Path(__file__).resolve().parent.parent / "assets" / "sfx"  # CC0 Kenney packs
_SAMPLES = {}


def sample(name, variant, rate=1.0):
    """A recorded CC0 sound: <name>_NNN.ogg from engine/assets/sfx (variant picks one take), resampled to SR, mono."""
    if name not in _SAMPLES:
        files = sorted(SFX_LIB.rglob(f"{name}_*.ogg")) or sorted(SFX_LIB.rglob(f"{name}.ogg"))
        if not files:
            raise ValueError(f"no sfx sample named {name!r} under {SFX_LIB}")
        _SAMPLES[name] = files
    x, sr = sf.read(str(_SAMPLES[name][variant % len(_SAMPLES[name])]), always_2d=True)
    x = x.mean(axis=1)
    n = int(len(x) * SR / sr / rate)
    return np.interp(np.linspace(0, len(x) - 1, n), np.arange(len(x)), x)


def rng_for(ev):
    return np.random.default_rng(int(ev["t"] * 1000) + len(ev["kind"]))


def render_event(ev):
    """Return (mono signal, default gain dB) for one sound event."""
    k, d, r = ev["kind"], ev.get("dur", 0.5), rng_for(ev)
    seed = int(r.integers(0, 1000))
    if k == "sample":  # {"name": "impactGlass_heavy", "v": variant, "rate": pitch, "verb": 0-1}
        x = norm(sample(ev["name"], ev.get("v", seed), ev.get("rate", 1.0)))
        if ev.get("verb"):
            x = verb(x, IR_ROOM, ev["verb"])
        return x, -14
    if k == "slap":
        return slap(), -15
    if k == "whoosh":
        return whoosh(0.4, 400, 3000), -18
    if k == "whooshDown":
        return whoosh(max(0.3, d), 3000, 400, rise=False), -19
    if k == "pin":
        return pin_click(), -16
    if k == "zip":
        return string_zip(d), -21
    if k == "type":
        return typewriter(max(0.2, d), seed), -22
    if k == "marker":
        return marker(max(0.2, d), seed), -21
    if k == "stamp":
        return stamp_sfx(1.1), -11
    if k == "boom":
        return boom(), -13
    if k == "buzz":
        return denied_buzz(), -17
    if k == "glitch":
        return glitch(), -17
    if k == "rip":
        return paper_rip(0.25) * 0.5, -22
    if k == "vibrate":
        return vibrate(ev.get("pulses", 2)), -12
    if k == "riser":
        return riser(max(0.4, d)), -16
    if k == "thuds":
        out = np.zeros(int(SR * 0.6))
        for i in range(6):
            x, s = thud(), int((i * 0.05) * SR)
            out[s:s + len(x)] += x[: len(out) - s] * 0.6
        return out, -18
    raise ValueError(f"unknown sound event kind: {k}")


class Bus:
    def __init__(self, n):
        self.buf = np.zeros((2, n))

    def add(self, x, at, gain_db=0.0, pan=0.0):
        if x.ndim == 1:
            left, right = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
            x = np.stack([x * left * 1.414, x * right * 1.414])
        s = max(0, int(at * SR))
        e = min(s + x.shape[1], self.buf.shape[1])
        if e > s:
            self.buf[:, s:e] += x[:, : e - s] * db(gain_db)


KNOWN_KINDS = {"sample", "slap", "whoosh", "whooshDown", "pin", "zip", "type", "marker", "stamp", "boom", "buzz", "glitch", "rip",
               "vibrate", "riser", "thuds"}
AI_TRIM_DB = {"rip": -6.0, "boom": -4.0, "whoosh": -3.0}  # AI takes that sit louder than the synth version they replace


def ai_take(ai_dir, ev):
    """An AI-made take of this sound (tools/sfx_ai.py -> audio/sfx/<kind>_<n>.wav), fitted to the event's length, or None."""
    files = sorted(ai_dir.glob(f"{ev['kind']}_*.wav")) if ai_dir else []
    if not files:
        return None
    x, sr = sf.read(str(files[int(rng_for(ev).integers(0, 1000)) % len(files)]))
    if ev["kind"] in ("type", "marker", "riser"):  # sustained sounds: cut to the event's duration
        L = int(SR * max(0.2, ev.get("dur", 0.5)))
        x = x[-L:] if ev["kind"] == "riser" else x[:L]
        f = min(len(x) // 4, int(0.04 * SR))
        x[-f:] *= np.linspace(1, 0, f)
        x[:f] *= np.linspace(0, 1, f) if ev["kind"] == "riser" else 1
    return x * db(AI_TRIM_DB.get(ev["kind"], 0.0))


def build_sfx(events, n, ai_dir=None):
    fx = Bus(n)
    for ev in events:
        ai = ai_take(ai_dir, ev)
        if ev["kind"] == "endhit" and ai is not None:
            fx.add(ai, ev["t"], -4)
            continue
        if ev["kind"] == "endhit":
            fx.add(stamp_sfx(1.3), ev["t"], -5)
            fx.add(boom(), ev["t"], -5)
            fx.add(verb(slap(1.2), IR_HALL, 0.5), ev["t"], -10)
            continue
        if ai is not None:  # an AI take wins; custom kinds (short.json "sfx") only exist as AI takes
            x, g = ai, (render_event(ev)[1] if ev["kind"] in KNOWN_KINDS else -15)
        else:
            x, g = render_event(ev)
        pan = ev.get("pan", float(rng_for(ev).uniform(-0.3, 0.3)))
        fx.add(x, ev["t"], ev.get("gain", g), pan)
    return fx.buf


# short.json "voice_fx": "hq": the TTS is 24 kHz (nothing above 12 kHz), so after cleanup an exciter rebuilds some air from
# the presence band; de-essing before it keeps the new top end from hissing; two compressors (slow leveller, fast peaks).
VO_HQ = ("highpass=f=80,equalizer=f=200:t=q:w=1.0:g=-2,equalizer=f=450:t=q:w=1.4:g=-1,equalizer=f=3200:t=q:w=1.2:g=2.5,"
         "deesser=i=0.35:m=0.5:f=0.5:s=o,acompressor=threshold=-24dB:ratio=2.5:attack=15:release=150:makeup=2,"
         "acompressor=threshold=-14dB:ratio=5:attack=2:release=60:makeup=2,aresample=48000,"
         "aexciter=amount=1.2:drive=5:blend=0:freq=5500:ceil=16000,equalizer=f=11000:t=h:w=0.7:g=1.5,alimiter=limit=0.9")


# "voice_fx": "natural": for cloned voices that sound synthetic under "hq". No exciter (its added top end is the
# "AI sheen"), one gentle compressor so the read keeps its dynamics, and a faint small-room early reflection so it
# sounds recorded in a space rather than generated dry.
VO_NATURAL = ("highpass=f=75,equalizer=f=220:t=q:w=1.0:g=-1.5,equalizer=f=2800:t=q:w=1.4:g=1.5,"
              "deesser=i=0.25:m=0.5:f=0.5:s=o,acompressor=threshold=-22dB:ratio=2:attack=20:release=200:makeup=2.5,"
              "aresample=48000,aecho=0.9:0.9:11|19|29:0.07|0.05|0.03,alimiter=limit=0.9")


def process_vo(d):
    tmp = d / "audio" / "vo_proc.wav"
    chain = ("highpass=f=70,equalizer=f=250:t=q:w=1.0:g=-1.5,equalizer=f=3000:t=q:w=1.2:g=2.5,"
             "equalizer=f=9500:t=h:w=0.7:g=1.5,acompressor=threshold=-20dB:ratio=3.5:attack=5:release=80:makeup=3.5,"
             "alimiter=limit=0.9")
    if load_spec(d).get("voice_fx") == "hq":
        chain = VO_HQ
    if load_spec(d).get("voice_fx") == "natural":
        chain = VO_NATURAL
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(d / "audio" / "vo.wav"), "-af", chain, "-ar", str(SR), "-ac", "1", str(tmp)], check=True)
    vo, _ = sf.read(tmp)
    return vo


def load_music(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ar", str(SR), "-ac", "2", "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).T.astype(np.float64)


def find_drops(src):
    """Times (s) where the track's energy jumps by DROP_RISE_DB+ and stays up; refined to the 20ms onset."""
    mono = src.mean(axis=0)
    hop = int(SR * 0.25)
    level = np.array([20 * np.log10(np.sqrt(np.mean(mono[i:i + hop] ** 2)) + 1e-9) for i in range(0, len(mono) - hop, hop)])
    drops = []
    i = 6
    while i < len(level) - 4:
        rise = level[i:i + 4].mean() - level[i - 6:i].mean()
        if rise >= DROP_RISE_DB:
            lo, hi = (i - 2) * hop, (i + 7) * hop  # detection fires early; the loudest onset may be ~1.5s later
            fine = int(SR * 0.02)
            e = [np.sum(mono[j:j + fine] ** 2) for j in range(lo, hi, fine)]
            jump = np.diff(10 * np.log10(np.array(e) + 1e-12))
            drops.append((lo + (int(np.argmax(jump)) + 1) * fine) / SR)
            i += 16  # skip the rest of this section
        else:
            i += 1
    return drops


def body_end(src):
    """End of a track's full-level body: generated tracks close with a fade/silence that must not be looped."""
    win = SR // 2
    mono = src.mean(axis=0)
    lv = np.array([20 * np.log10(np.sqrt(np.mean(mono[i:i + win] ** 2)) + 1e-9) for i in range(0, len(mono) - win, win)])
    loud = np.nonzero(lv > np.median(lv) - 6)[0]
    return (loud[-1] + 1) * win if len(loud) else src.shape[1]


def looped(src, start, n, xf):
    """n samples of src from `start`, looping back to `start` with an xf-sample crossfade whenever it runs out."""
    body = src[:, int(start * SR):body_end(src)]
    out = body[:, :n]
    ramp = np.linspace(0, 1, xf)
    while out.shape[1] < n:
        tail, head = out[:, -xf:], body[:, :xf]
        out = np.concatenate([out[:, :-xf], tail * (1 - ramp) + head * ramp, body[:, xf:]], axis=1)
    return out[:, :n]


def chapter_bed(m, d, facts, L):
    """Long-form: music.tracks [{file, at, from?, gain?}] - each track plays from its cue (events.js resolves `at`)
    until the next one, looping if the chapter outlasts it, with XF-second crossfades at every boundary."""
    XF = 4.0
    starts, tracks = facts["musicAt"], m["tracks"]
    mus, cache, notes = np.zeros((2, L)), {}, []
    for i, (tr, t0) in enumerate(zip(tracks, starts)):
        t1 = starts[i + 1] if i + 1 < len(tracks) else L / SR
        a, b = max(0, int((t0 - (XF / 2 if i else 0)) * SR)), min(L, int((t1 + XF / 2) * SR))
        if tr["file"] not in cache:
            cache[tr["file"]] = load_music(d / tr["file"])
        seg = looped(cache[tr["file"]], tr.get("from", 0.0), b - a, int(3.0 * SR)) * db(tr.get("gain", 0.0))
        env = np.ones(b - a)
        f = int(XF * SR)
        if i:
            env[:f] = np.linspace(0, 1, f) ** 0.5
        if i + 1 < len(tracks):
            env[-f:] = np.linspace(1, 0, f) ** 0.5
        mus[:, a:b] += seg * env
        notes.append(f"{tr['file'].split('/')[-1]}@{t0:.1f}s")
    return mus, "chapters: " + ", ".join(notes)


def looped_intro(src, m, drops, drop_cue, L):
    """Land the track's drop on the drop cue when the track's build-up is shorter than the video's: the last `loop_intro`
    seconds before the drop (a bar-aligned phrase, riser included) play once, and the calm first half of that phrase
    loops before it. music "drop_at" (track seconds) overrides the detected drop; it is refined to the 20 ms onset."""
    P = float(m["loop_intro"])
    d = float(m.get("drop_at") or (drops[0] if drops else 0))
    mono, fine = src.mean(axis=0), int(SR * 0.02)
    lo = max(0, int((d - 0.3) * SR))
    e = [np.sum(mono[j:j + fine] ** 2) for j in range(lo, lo + int(0.6 * SR), fine)]
    d = (lo + (int(np.argmax(np.diff(10 * np.log10(np.array(e) + 1e-12)))) + 1) * fine) / SR
    if d < P:
        raise SystemExit(f"music loop_intro {P}s is longer than the track's build-up ({d:.2f}s before the drop)")
    tt = np.arange(L) / SR + (d - drop_cue)
    early = tt < d - P
    tt[early] = (d - P) + np.mod(tt[early] - (d - P), P / 2)
    idx = (tt * SR).astype(int)
    ok = idx < src.shape[1]
    mus = np.zeros((2, L))
    mus[:, ok] = src[:, idx[ok]]
    fade = int(0.06 * SR)
    mus[:, :fade] *= np.linspace(0, 1, fade)
    return mus, f"drop at track {d:.2f}s -> video {drop_cue:.2f}s; first half of the {P:.0f}s build loops before it"


def music_bed(spec, d, facts, L):
    m = spec.get("music") or {}
    if m.get("tracks"):
        return chapter_bed(m, d, facts, L)
    if not m.get("file"):
        return np.zeros((2, L)), "no music"
    src = load_music(d / m["file"])
    drops = find_drops(src)
    drop_cue, end_hit = facts["drop"], facts["endHit"]
    if m.get("loop_intro") and drop_cue is not None:
        return looped_intro(src, m, drops, drop_cue, L)
    if drops and m.get("drop_fill"):  # use the first drop late enough in the track that music plays from frame one
        drops = [x for x in drops if x >= drop_cue]   # none late enough: start the track at 0, unaligned
    start = drops[0] - drop_cue if drops and drop_cue is not None else 0.0
    mus = np.zeros((2, L))
    fade = int(0.06 * SR)
    # video t -> track t + start; negative start means the music enters later
    v0 = max(0, int(-start * SR))
    s0 = max(0, int(start * SR))
    later = [x for x in drops[1:] if x - start > end_hit + 1.0]
    cut = L if not later else int((end_hit - 0.04) * SR)
    seg = src[:, s0:s0 + cut - v0]
    mus[:, v0:v0 + seg.shape[1]] = seg
    mus[:, v0:v0 + fade] *= np.linspace(0, 1, fade)
    note = f"drops {[round(x, 2) for x in drops]}; track starts at {start:.2f}s"
    if later:
        mus[:, cut - fade:cut] *= np.linspace(1, 0, fade)
        j0 = int((later[0] - 0.04) * SR)
        tail = src[:, j0:j0 + (L - cut)]
        mus[:, cut:cut + tail.shape[1]] = tail
        note += f"; jumps to {later[0]:.2f}s on the final hit"
    return mus, note


AMB_LIB = SFX_LIB.parent / "ambience"  # drop real recordings here: <name>.wav / .mp3 / .ogg / .flac (CC0 or licensed)


AI_AMB = None  # audio/sfx of the short being mixed (sfx_ai.py writes amb_<name>.wav there from an ambience "prompt")


def ambience_bed(spec, facts, L):
    """short.json "ambience": [{name, from?, to?, db?}] -> a stereo bed. A recording in engine/assets/ambience/<name>.*
    wins over the synthesized version; either is looped with crossfades to the needed length and faded at the edges."""
    out, notes = np.zeros((2, L)), []
    for amb, (t0, t1) in zip(spec.get("ambience", []), facts.get("ambienceAt", [])):
        a, b = max(0, int(t0 * SR)), min(L, int((t1 if t1 is not None else L / SR) * SR))
        if b <= a:
            continue
        rec = next((f for f in [AI_AMB / f"amb_{amb['name']}.wav"] if f.exists()), None) or \
            next((f for ext in ("wav", "mp3", "ogg", "flac") for f in [AMB_LIB / f"{amb['name']}.{ext}"] if f.exists()), None)
        if rec:
            src = load_music(rec)
            seg = looped(src, 0.0, b - a, int(min(2.0, src.shape[1] / SR / 4) * SR))
            notes.append(f"{amb['name']} (recorded)")
        elif amb["name"] in AMBIENCE:
            seg = AMBIENCE[amb["name"]](b - a)
            notes.append(f"{amb['name']} (synth)")
        else:
            raise ValueError(f"no ambience named {amb['name']!r}: add engine/assets/ambience/{amb['name']}.wav or use one of {sorted(AMBIENCE)}")
        f_in, f_out = int(min(0.6, (b - a) / SR / 4) * SR), int(min(1.2, (b - a) / SR / 4) * SR)
        env = np.ones(b - a); env[:f_in] = np.linspace(0, 1, f_in); env[len(env) - f_out:] = np.linspace(1, 0, f_out)
        out[:, a:b] += seg * env * db(amb.get("db", -30))
    return out, notes


def ride_bed(d, vo, bed, target=6.5, max_cut=14.0, passes=2):
    """Lower music+sfx under any narration word that sits less than `target` dB over it (a quiet word in a loud passage, or a
    hit landing on speech). The cut is smoothed so it fades in and out; two passes cover the smoothing losing depth."""
    words = json.loads((d / "audio" / "words.json").read_text(encoding="utf-8"))
    rms_db = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
    pad, k = int(0.04 * SR), int(0.08 * SR)
    for _ in range(passes):
        cut = np.zeros(bed.shape[1])
        for w in words:
            s, e = int(w["s"] * SR), int(max(w["e"], w["s"] + 0.08) * SR)
            if e <= s or e > vo.shape[1]:
                continue
            m = rms_db(vo[:, s:e]) - rms_db(bed[:, s:e])
            if m < target:
                a, b = max(0, s - pad), min(len(cut), e + pad)
                cut[a:b] = np.minimum(cut[a:b], -min(max_cut, target - m))
        cut = np.convolve(cut, np.ones(k) / k, mode="same")
        bed = bed * db(cut)[None, :]
    return bed


def vo_margins(d, vo, bed):
    """Per narration word: VO level minus music+sfx level (dB) over the word's span -> audio/mix_stats.json."""
    words = json.loads((d / "audio" / "words.json").read_text(encoding="utf-8"))
    rms_db = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
    rows = []
    for w in words:
        s, e = int(w["s"] * SR), int(max(w["e"], w["s"] + 0.08) * SR)
        if e > s and e <= vo.shape[1]:
            rows.append({"w": w["w"], "s": w["s"], "margin": round(float(rms_db(vo[:, s:e]) - rms_db(bed[:, s:e])), 1)})
    (d / "audio" / "mix_stats.json").write_text(json.dumps({"words": rows}, indent=0), encoding="utf-8")
    return rows


def main():
    d = short_dir()
    spec = load_spec(d)
    facts = json.loads((d / "audio" / "events.json").read_text(encoding="utf-8"))
    dur, end_hit = facts["duration"], facts["endHit"]
    n = int(SR * dur)
    L = n + SR * 4

    vo = process_vo(d)
    vo_track = np.zeros(L)
    s = int(VO_OFFSET * SR)
    vo_track[s:s + len(vo)] = vo[: L - s]
    vo_st = verb(vo_track, IR_ROOM, 0.04)[:, :L]

    mus, note = music_bed(spec, d, facts, L)
    env = envelope(vo_track)
    thr = 0.02
    duck = db(DUCK_DB * np.clip(env / thr, 0, 1) ** 0.7)
    tt = np.arange(L) / SR
    free = np.interp(tt, [end_hit - 0.1, end_hit], [0.0, 1.0])  # no ducking after the narration: let the hit land
    mus *= duck * (1 - free) + free
    mus *= db(np.interp(tt, [end_hit - 0.1, end_hit], [0.0, 5.0]))[None, :]
    mus *= np.interp(tt, [dur - 1.6, dur], [1.0, 0.0])[None, :] ** 1.3

    fx = build_sfx(facts["events"], L, d / "audio" / "sfx") * db(-3.5 * np.clip(env / thr, 0, 1))
    fx_wet = verb(fx.mean(axis=0), IR_ROOM, 0.15)[:, :L]
    fx = fx * 0.9 + fx_wet * 0.4

    global AI_AMB
    AI_AMB = d / "audio" / "sfx"
    amb, amb_notes = ambience_bed(spec, facts, L)
    amb *= db(-4.0 * np.clip(env / thr, 0, 1))[None, :]  # beds tuck under the voice a little
    bed = mus * db(spec.get("music", {}).get("db", MUSIC_BED_DB)) + fx * db(-1.0) + amb
    bed = ride_bed(d, vo_st, bed)
    margins = vo_margins(d, vo_st, bed)
    mix = (vo_st + bed)[:, :n]
    tail_n = int(0.35 * SR)
    mix[:, -tail_n:] *= np.linspace(1, 0, tail_n) ** 2
    pre = d / "audio" / "mix_pre.wav"
    sf.write(pre, norm(mix, 0.9).T, SR, subtype="FLOAT")

    out = d / "audio" / "mix.wav"
    stats = subprocess.run(["ffmpeg", "-v", "info", "-i", str(pre), "-af", "loudnorm=I=-14:TP=-1.2:LRA=9:print_format=json",
                            "-f", "null", "-"], capture_output=True, text=True).stderr
    js = json.loads(stats[stats.rindex("{"):stats.rindex("}") + 1])
    ln = (f"loudnorm=I=-14:TP=-1.2:LRA=9:measured_I={js['input_i']}:measured_TP={js['input_tp']}:"
          f"measured_LRA={js['input_lra']}:measured_thresh={js['input_thresh']}:offset={js['target_offset']}:linear=true")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(pre), "-af", ln, "-ar", str(SR), "-c:a", "pcm_s16le", str(out)], check=True)
    print(f"music: {note}" + (f"; ambience: {', '.join(amb_notes)}" if amb_notes else ""))
    if margins:
        print(f"narration over bed: min {min(m['margin'] for m in margins)} dB, median {float(np.median([m['margin'] for m in margins])):.1f} dB")
    print(f"{len(facts['events'])} sound events; measured {js['input_i']} LUFS -> {out}")


if __name__ == "__main__":
    main()
