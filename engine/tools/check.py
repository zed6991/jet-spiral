"""Free pre-flight checks on a short, run after events + mix. Usage: python tools/check.py <shortDir>
Writes out/check.txt. FAIL = objectively broken (exit 1; make.py review will not spend money until fixed).
WARN = pacing/readability judgement calls worth a look."""
import json
import re
import subprocess
import sys

from common import load_spec, short_dir

DEAD_GAP_S = 2.5        # longest stretch with no sound event and no camera move
MIN_MARGIN_DB = 6.0     # narration must sit this far above music + sfx on every word
MIN_CAPTION_S = 0.3     # shorter caption chunks flash by unread
MIN_WORD_S = 0.06       # shorter = the aligner guessed (zero-length or unmatched word), so cues/captions near it drift
TARGET_LUFS, LUFS_TOL = -14.0, 1.0
MAX_TRUE_PEAK = -1.0


def dead_gaps(facts):
    """Stretches of the board section where nothing moves and nothing sounds."""
    t0, t1 = facts["board"]["start"], facts["endHit"]
    beats = sorted([ev["t"] for ev in facts["events"]] + [t for m in facts["moves"] for t in m])
    beats = [t0] + [t for t in beats if t0 < t < t1] + [t1]
    return [(a, b) for a, b in zip(beats, beats[1:]) if b - a > DEAD_GAP_S]


def loudness(d):
    err = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(d / "audio" / "mix.wav"), "-af", "ebur128=peak=true",
                          "-f", "null", "-"], capture_output=True, text=True).stderr
    summary = err[err.rindex("Summary:"):]
    lufs = float(re.search(r"I:\s+(-?[\d.]+) LUFS", summary).group(1))
    peak = float(re.search(r"Peak:\s+(-?[\d.]+) dBFS", summary).group(1))
    return lufs, peak


def run_checks(d):
    facts = json.loads((d / "audio" / "events.json").read_text(encoding="utf-8"))
    words = json.loads((d / "audio" / "words.json").read_text(encoding="utf-8"))
    stats = json.loads((d / "audio" / "mix_stats.json").read_text(encoding="utf-8"))
    fails, warns, notes = [], [], []

    for a, b in dead_gaps(facts):
        warns.append(f"dead moment {a:.2f}-{b:.2f}s ({b - a:.1f}s with no camera move or sound): add a stamp, note or focus")
    for m in stats["words"]:
        if m["margin"] < MIN_MARGIN_DB:
            fails.append(f"narration buried at {m['s']:.2f}s '{m['w']}': only {m['margin']} dB over music+sfx (want {MIN_MARGIN_DB})")
    for c in facts["captions"]:
        if c["e"] - c["s"] < MIN_CAPTION_S:
            warns.append(f"caption '{c['text']}' at {c['s']:.2f}s is on screen for only {c['e'] - c['s']:.2f}s")
    for w in words:
        if w["e"] - w["s"] < MIN_WORD_S:
            fails.append(f"word '{w['w']}' at {w['s']:.2f}s has a {w['e'] - w['s']:.2f}s timing: the aligner guessed, so cues near it may drift")
    lufs, peak = loudness(d)
    notes.append(f"loudness {lufs} LUFS, true peak {peak} dBFS")
    if abs(lufs - TARGET_LUFS) > LUFS_TOL:
        fails.append(f"loudness {lufs} LUFS, want {TARGET_LUFS} +/- {LUFS_TOL}")
    if peak > MAX_TRUE_PEAK:
        fails.append(f"true peak {peak} dBFS, want <= {MAX_TRUE_PEAK}")
    unused = [k for k in load_spec(d).get("keywords", []) if not any(k.upper() in c["text"].upper() for c in facts["captions"])]
    if unused:
        notes.append(f"keywords never captioned (hook/finale words are not captioned): {unused}")
    return fails, warns, notes


def main():
    d = short_dir()
    fails, warns, notes = run_checks(d)
    lines = [f"FAIL  {f}" for f in fails] + [f"WARN  {w}" for w in warns] + [f"info  {n}" for n in notes]
    lines.append(f"{len(fails)} failure(s), {len(warns)} warning(s)")
    (d / "out").mkdir(exist_ok=True)
    (d / "out" / "check.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print("\n".join(lines))
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
