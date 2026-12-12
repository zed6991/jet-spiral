"""Narration. Usage: python tools/tts.py <shortDir> [voice ...]
Voice defaults to short.json "voice"; delivery notes come from short.json "direction". Takes -> audio/takes/<voice>.wav
Backends: OpenRouter (Gemini TTS, paid) by default; short.json "tts": "local" (or env LOCAL=1) runs Qwen3-TTS on this
Mac through mlx-audio (free). Local voices: Ryan, Aiden (English male), Vivian, Serena (female), ...
"tts": "comfy" runs Qwen3-TTS (MLX) as a node in a local ComfyUI (custom_nodes/ComfyUI-Qwen3TTS-MLX). A named speaker uses
CustomVoice with the "direction" as style; with short.json "voice_design" (a description of the voice), VoiceDesign creates
the voice instead. "tts_seed" fixes the take (default 7). "tts_takes": n makes n takes (seeds tts_seed, +1, ...; "tts_window": [lo, hi] seconds penalises takes outside it), transcribes
each locally and keeps the one that reads the script most faithfully with the fewest dead-air pauses (others kept as takes/<voice>_s<seed>.wav).
"tts": "clone" copies a real reference voice with Chatterbox (mlx-audio, MIT): "voice_ref" names a clip in ~/ai/voice-refs/refs
(or is a path to a wav). The script is read in chunks of a few sentences, each chunk gets "tts_takes" takes and the most
faithful one is kept. "tts_exaggeration" (0.5) sets expressiveness, "tts_cfg" (0.5) how tightly pacing follows the reference.
With "tts_engine": "voxcpm" the clone is made by VoxCPM2 instead (tts_vox_worker.py, 48 kHz). The owner's narrator since
12 Dec 2026 is "voice_ref": "voice1" on that engine; takes whose pitch drifts from the reference score lower."""
import hashlib
import json
import os
import re
import subprocess
import sys
import urllib.error
import urllib.request
from pathlib import Path

import numpy as np
import soundfile as sf

from common import load_key, load_spec, short_dir

MODEL = os.environ.get("TTS_MODEL", "google/gemini-3.8-flash-tts")
SAMPLE_RATE = 24000
DEFAULT_DIRECTION = ("Narrate this YouTube Short like a gripping documentary storyteller: confident, low, punchy and "
                     "fast-paced, but crisp and clear. Only short beats at the ellipses.")


def synth(d, voice, script, direction, key):
    body = {"model": MODEL, "input": script, "voice": voice, "response_format": "pcm", "instructions": direction}
    req = urllib.request.Request("https://openrouter.ai/api/v1/audio/speech", data=json.dumps(body).encode(),
                                 headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=180) as resp:
        ctype = resp.headers.get("Content-Type", "")
        data = resp.read()
    rate = int(ctype.split("rate=")[1].split(";")[0]) if "rate=" in ctype else SAMPLE_RATE
    out_dir = d / "audio" / "takes"
    out_dir.mkdir(parents=True, exist_ok=True)
    pcm = out_dir / f"{voice}.pcm"
    pcm.write_bytes(data)
    wav = pcm.with_suffix(".wav")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(rate), "-ac", "1", "-i", str(pcm), str(wav)], check=True)
    pcm.unlink()
    print(f"{wav.name}: {len(data) / 2 / rate:.2f}s")
    return wav


PARA_GAP, CHAPTER_GAP, CHUNK_CHARS = 0.5, 1.6, 4000  # one request per chapter: fewer voice shifts between requests


def chunks(script):
    """Long scripts: paragraphs (blank line) grouped into <= CHUNK_CHARS requests; a double blank line is a chapter break.
    Returns [(text, gap_after_seconds)]."""
    out = []
    for chapter in re.split(r"\n\s*\n\s*\n", script.strip()):
        paras = [p.strip() for p in re.split(r"\n\s*\n", chapter) if p.strip()]
        cur = ""
        for p in paras:
            if cur and len(cur) + len(p) > CHUNK_CHARS:
                out.append([cur, PARA_GAP]); cur = ""
            cur = f"{cur}\n\n{p}" if cur else p
        if cur:
            out.append([cur, PARA_GAP])
        out[-1][1] = CHAPTER_GAP
    out[-1][1] = 0.0
    return out


def synth_long(d, voice, script, direction, key):
    """Synthesise chunk by chunk and join with silences; keeps each request well inside the model's output limit."""
    parts = chunks(script)
    tmp = d / "audio" / "takes" / "_parts"
    tmp.mkdir(parents=True, exist_ok=True)
    pieces = []
    for i, (text, gap) in enumerate(parts):
        wav = tmp / f"{voice}_{hashlib.sha1((direction + text).encode()).hexdigest()[:12]}.wav"  # edits only re-pay for changed chunks
        if not wav.exists():
            w = synth(d, voice, text, direction, key)
            w.replace(wav)
        x, sr = sf.read(wav, dtype="float32")
        f = int(0.012 * sr)  # soft edges: no clicks where chunks meet
        x[:f] *= np.linspace(0, 1, f, dtype="float32"); x[-f:] *= np.linspace(1, 0, f, dtype="float32")
        pieces += [x, np.zeros(int(gap * sr), dtype="float32")]
        print(f"  part {i + 1}/{len(parts)}: {len(x) / sr:.1f}s")
    out = d / "audio" / "takes" / f"{voice}.wav"
    sf.write(out, np.concatenate(pieces), sr, subtype="PCM_16")
    print(f"{out.name}: {sum(len(p) for p in pieces) / sr:.1f}s from {len(parts)} parts")


_VENV_PY = ("Scripts", "python.exe") if os.name == "nt" else ("bin", "python")
LOCAL_PY = os.environ.get("LOCAL_TTS_PY", str(Path.home() / "ai" / "tts-venv" / Path(*_VENV_PY)))
LOCAL_MODEL = os.environ.get("LOCAL_TTS_MODEL", "mlx-community/Qwen3-TTS-12Hz-1.7B-CustomVoice-bf16")


def synth_local(d, voice, script, direction):
    """Qwen3-TTS CustomVoice via mlx-audio: a fixed named speaker plus a style instruction (the "direction")."""
    out_dir = d / "audio" / "takes"
    out_dir.mkdir(parents=True, exist_ok=True)
    prefix = out_dir / f"_{voice}_local"
    for f in out_dir.glob(prefix.name + "*.wav"):
        f.unlink()
    cmd = [LOCAL_PY, "-m", "mlx_audio.tts.generate", "--model", LOCAL_MODEL, "--voice", voice, "--instruct", direction,
           "--text", script, "--file_prefix", str(prefix), "--audio_format", "wav", "--join_audio"]
    r = subprocess.run(cmd, capture_output=True, text=True)
    made = sorted(out_dir.glob(prefix.name + "*.wav"))
    if r.returncode != 0 or not made:
        raise SystemExit(f"local TTS failed ({LOCAL_PY}):\n{(r.stderr or r.stdout)[-1500:]}")
    wav = out_dir / f"{voice}.wav"
    made[0].replace(wav)
    x, sr = sf.read(wav)
    print(f"{wav.name}: {len(x) / sr:.2f}s (local {LOCAL_MODEL.split('/')[-1]})")
    return wav


CUSTOM_SPEAKERS = {"Aiden", "Dylan", "Eric", "Ono_Anna", "Ryan", "Serena", "Sohee", "Uncle_Fu", "Vivian"}


VOICE_REFS = Path(os.environ.get("VOICE_REFS", str(Path.home() / "ai" / "voice-refs" / "refs")))
VOX_PY = os.environ.get("VOX_PY", str(Path.home() / "tts_env" / "tests" / "vox" / "Scripts" / "python.exe"))
CLONE_MODEL = os.environ.get("CLONE_MODEL", "mlx-community/chatterbox-fp16")


def clone_chunks(script, words=38):
    """Split at sentence ends into chunks of up to ~`words` words, so each Chatterbox request stays short and stable."""
    out, cur = [], []
    for s in re.split(r"(?<=[.!?])\s+", script.strip()):
        if cur and len(" ".join(cur + [s]).split()) > words:
            out.append(" ".join(cur)); cur = []
        cur.append(s)
    return out + ([" ".join(cur)] if cur else [])


def trim(x, sr, thresh=0.012, pad=0.03):
    idx = np.where(np.abs(x) > thresh)[0]
    if not len(idx):
        return x
    return x[max(0, idx[0] - int(pad * sr)): idx[-1] + int(pad * sr)]


def median_pitch(path):
    """Median pitch (Hz) of the voiced parts, by autocorrelation."""
    x, sr = sf.read(path)
    x = x if x.ndim == 1 else x[:, 0]
    w, found = int(0.04 * sr), []
    level = np.sqrt(np.mean(x ** 2))
    for i in range(0, len(x) - w, w):
        s = x[i:i + w] - x[i:i + w].mean()
        if np.sqrt(np.mean(s ** 2)) < level:
            continue
        a = np.correlate(s, s, "full")[w - 1:]
        lo, hi = int(sr / 320), int(sr / 65)
        k = lo + int(a[lo:hi].argmax())
        if a[k] > 0.5 * a[0]:
            found.append(sr / k)
    return float(np.median(found)) if found else 0.0


def synth_clone(d, voice, script, spec):
    """Chatterbox (or VoxCPM2) clone of a reference voice: chunked, best of n takes per chunk, joined with short breaths of silence."""
    import stable_whisper
    ref = Path(spec.get("voice_ref", ""))
    ref = ref if ref.suffix == ".wav" and ref.exists() else VOICE_REFS / f"{spec.get('voice_ref')}.wav"
    if not ref.exists():
        raise SystemExit(f"voice_ref {spec.get('voice_ref')!r}: no such clip in {VOICE_REFS}")
    takes_dir = d / "audio" / "takes"
    work = takes_dir / "_clone"
    if work.exists():
        for f in work.glob("*.wav"):
            f.unlink()
    work.mkdir(parents=True, exist_ok=True)
    chunks = clone_chunks(script)
    n = int(spec.get("tts_takes", 3))
    job = {"ref": str(ref), "out": str(work), "chunks": chunks, "takes": n, "seed": int(spec.get("tts_seed", 7)),
           "exaggeration": float(spec.get("tts_exaggeration", 0.5)), "cfg": float(spec.get("tts_cfg", 0.5)),
           "temperature": float(spec.get("tts_temperature", 0.8)), "model": CLONE_MODEL}
    (work / "job.json").write_text(json.dumps(job))
    vox = spec.get("tts_engine") == "voxcpm"
    py, worker = (VOX_PY, "tts_vox_worker.py") if vox else (LOCAL_PY, "tts_clone_worker.py")
    r = subprocess.run([py, str(Path(__file__).with_name(worker)), str(work / "job.json")],
                       capture_output=True, text=True, encoding="utf-8", errors="replace")
    ref_pitch = median_pitch(ref) if vox else 0
    if r.returncode != 0:
        raise SystemExit(f"clone TTS failed:\n{(r.stderr or r.stdout)[-1500:]}")
    model = stable_whisper.load_model(os.environ.get("ALIGN_MODEL", "small.en"), device="cpu")
    gap = float(spec.get("tts_gap", 0.34))
    parts = []
    for i, text in enumerate(chunks):
        rows = []
        for k in range(n):
            wav = work / f"c{i}_t{k}.wav"
            score, acc, gaps = take_score(wav, text, model)
            rate = len(text.split()) / sf.info(wav).duration   # words per second: penalise rushed or dragging reads
            score -= 8.0 * max(0.0, abs(rate - 2.75) - 0.45)
            if ref_pitch:   # keep one narrator: more than 1.5 semitones off the reference costs points
                drift = 12 * np.log2(max(median_pitch(wav), 1) / ref_pitch)
                score -= 4.0 * max(0.0, abs(drift) - 1.5)
            rows.append((round(score, 1), k, acc, rate))
        score, k, acc, rate = max(rows)
        print(f"  chunk {i + 1}/{len(chunks)}: take {k} (words {acc:.0f}%, {rate:.2f} w/s; scores {[r[0] for r in rows]})")
        x, sr = sf.read(work / f"c{i}_t{k}.wav")
        parts += [trim(x, sr), np.zeros(int(gap * sr))]
    x = np.concatenate(parts[:-1])
    fade = int(0.01 * sr)
    x[:fade] *= np.linspace(0, 1, fade); x[-fade:] *= np.linspace(1, 0, fade)
    out = takes_dir / f"{voice}.wav"
    sf.write(out, x, sr)
    print(f"{out.name}: {len(x) / sr:.2f}s ({'VoxCPM2' if vox else 'Chatterbox'} clone of {ref.stem}, {len(chunks)} chunks x {n} takes)")
    return out


def take_score(wav, script, model):
    """Higher is better: word accuracy of a local transcript against the script (0-100), minus dead air and clipping."""
    import difflib
    norm = lambda s: re.sub(r"[^a-z0-9' ]", " ", s.lower().replace("-", " ")).split()
    heard = model.transcribe(str(wav), language="en", verbose=None).text
    acc = 100 * difflib.SequenceMatcher(None, norm(script), norm(heard)).ratio()
    err = subprocess.run(["ffmpeg", "-i", str(wav), "-af", "silencedetect=n=-38dB:d=0.75", "-f", "null", "-"], capture_output=True, text=True).stderr
    x, rate = sf.read(wav)
    starts = [float(v) for v in re.findall(r"silence_start: ([0-9.]+)", err)]
    gaps = sum(1 for v in starts if 0.3 < v < len(x) / rate - 0.8)   # long pauses inside the read
    clip = float(np.mean(np.abs(x) > 0.985)) * 1e4
    return acc - 1.5 * gaps - clip, acc, gaps


def synth_comfy(d, voice, script, spec):
    """Qwen3-TTS 1.7B in ComfyUI: CustomVoice for a named speaker, VoiceDesign when short.json has "voice_design"."""
    n = int(spec.get("tts_takes", 1))
    if n <= 1:
        return synth_comfy_take(d, voice, script, spec, int(spec.get("tts_seed", 7)), f"{voice}.wav")
    import shutil
    import stable_whisper
    model = stable_whisper.load_model(os.environ.get("ALIGN_MODEL", "base.en"), device="cpu")
    seed0, rows = int(spec.get("tts_seed", 7)), []
    for k in range(n):
        wav = synth_comfy_take(d, voice, script, spec, seed0 + k, f"{voice}_s{seed0 + k}.wav")
        score, acc, gaps = take_score(wav, script, model)
        dur = sf.info(wav).duration
        lo, hi = spec.get("tts_window", [0, 1e9])   # e.g. [33, 40]: takes outside this length lose 3 points per second
        score -= 3.0 * (max(0.0, lo - dur) + max(0.0, dur - hi))
        rows.append((round(score), -dur, seed0 + k, wav))   # ties go to the tighter, punchier read
        print(f"  seed {seed0 + k}: score {score:.1f} (words {acc:.1f}%, long pauses {gaps}, {dur:.1f}s)")
    score, _, seed, wav = max(rows)
    out = d / "audio" / "takes" / f"{voice}.wav"
    shutil.copyfile(wav, out)
    print(f"best take: seed {seed} (score {score:.1f}) -> {out.name}")
    return out


def synth_comfy_take(d, voice, script, spec, seed, name):
    import comfy
    direction = spec.get("direction", DEFAULT_DIRECTION)
    if spec.get("voice_design"):
        mode, speaker, instruct = "VoiceDesign 1.7B", "none", f"{spec['voice_design']} {direction}"
    elif voice in CUSTOM_SPEAKERS:
        mode, speaker, instruct = "CustomVoice 1.7B", voice, direction
    else:
        raise SystemExit(f"voice {voice!r}: use one of {sorted(CUSTOM_SPEAKERS)} or set short.json voice_design")
    graph = {
        "1": {"class_type": "Qwen3TTSMLX", "inputs": {"text": script, "mode": mode, "instruct": instruct, "speaker": speaker,
              "seed": seed, "temperature": float(spec.get("tts_temperature", 0.9)), "speed": 1.0}},
        "2": {"class_type": "SaveAudio", "inputs": {"audio": ["1", 0], "filename_prefix": f"audio/oneshot/{d.name}_vo"}},
    }
    files = comfy.run(graph, f"Qwen3-TTS ({mode})")
    wav = comfy.fetch(files[0], d / "audio" / "takes" / name, rate=SAMPLE_RATE, mono=True)
    x, sr = sf.read(wav)
    print(f"{wav.name}: {len(x) / sr:.2f}s (ComfyUI Qwen3-TTS {mode}, seed {seed})")
    return wav


def main():
    d = short_dir()
    spec = load_spec(d)
    voices = sys.argv[2:] or [spec.get("voice", "Charon")]
    script = (d / "script.txt").read_text(encoding="utf-8").strip()
    if spec.get("tts") == "clone":
        for v in voices:
            synth_clone(d, v, script, spec)
        return
    if spec.get("tts") == "comfy":
        for v in voices:
            synth_comfy(d, v, script, spec)
        return
    if spec.get("tts") == "local" or os.environ.get("LOCAL") == "1":
        for v in voices:
            synth_local(d, v, script, spec.get("direction", DEFAULT_DIRECTION))
        return
    key = load_key()
    for v in voices:
        try:
            if len(script) > CHUNK_CHARS:
                synth_long(d, v, script, spec.get("direction", DEFAULT_DIRECTION), key)
            else:
                synth(d, v, script, spec.get("direction", DEFAULT_DIRECTION), key)
        except urllib.error.HTTPError as err:
            raise SystemExit(f"{v}: HTTP {err.code} {err.read()[:300]!r}")


if __name__ == "__main__":
    main()
