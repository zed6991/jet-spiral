"""One command from script to finished short.

  python engine/tools/make.py new <name>            scaffold shorts/<name>/ in the house real style (short.json, script.txt,
                                                    upload.txt); add --board for the old evidence-board template
  python engine/tools/make.py <shortDir> [steps]    run steps (default: all)

Steps, in order: preflight voice vo align broll music events sfx mix check layout snaps render qc review
  preflight  script length, kit, upload.txt title/category/sources -> out/preflight.txt (stops the build on a FAIL)
  voice   narration take for short.json "voice" (skipped if audio/takes/<voice>.wav exists; --force to redo)
  vo      tighten pauses + tempo -> audio/vo.wav
  align   word timings -> audio/words.json (local forced alignment if stable-ts is installed, else paid API)
  broll   find YouTube b-roll snippets for short.json "clips" (reel style; skips clips already found)
  music   generate a score from music.prompt (skipped if music.file exists)
  events  validate cues + export sound events
  sfx     AI sound-effect pack from Stable Audio 3 in local ComfyUI, only when short.json "sfx_ai" is true (skips made kinds)
  mix     sound design + music + loudness -> audio/mix.wav
  check   free pre-flight checks -> out/check.txt (reports only; never stops the build)
  layout  real style only: text overlap, off-frame and Shorts-interface checks -> out/layout.txt (reports only)
  snaps   review stills -> out/sheet.jpg
  render  parallel 1080x1920 export -> out/<name>.mp4
  qc      checks the finished MP4: size, frame rate, length, brightness -> out/qc.txt (reports only)
  clip    (opt-in) test render of the first 15 s -> out/<name>_clip.mp4; FROM=10 TO=25 picks another stretch
  review  (opt-in, paid) AI critique of the stills contact sheet + mix; refuses while check fails (--force)
Examples: make.py shorts/foo            everything except review
          make.py shorts/foo snaps      just re-check visuals after editing short.json
          make.py shorts/foo events mix render   after changing cues only
"""
import json
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

ENGINE = Path(__file__).resolve().parent.parent
PROJECT = ENGINE.parent
TOOLS = ENGINE / "tools"
STEPS = ["preflight", "voice", "vo", "align", "broll", "music", "events", "sfx", "mix", "check", "layout", "snaps", "render", "qc"]

TEMPLATE = {
    "title": "Working Title",
    "voice": "Charon",
    "tempo": 1.06,
    "direction": "Narrate this YouTube Short like a gripping news explainer: a confident, low, slightly gravelly storyteller. "
                 "Punchy, fast-paced and urgent, but crisp and clear. Only short beats at the ellipses.",
    "music": {"file": "audio/music/score.mp3", "drop": "<phrase where the beat should drop>",
              "prompt": "Instrumental only, no vocals. About 45 seconds. Tense modern underscore, 118 BPM, quiet tense intro, "
                        "a big drop around 15 seconds, a breakdown, then a second big hit around 45 seconds."},
    "keywords": [],
    "hook": {"pages": [{"at": "<first word>", "lines": [{"size": 120, "words": ["HOOK", "WORDS"]}]}]},
    "board": {"start": "<cue>", "items": [
        {"type": "folder", "at": "<cue>", "file": "CASE FILE", "title": ["LINE ONE", "LINE TWO"], "sub": "place  ·  date",
         "date": {"text": "DATE", "at": "<cue>"}}]},
    "finale": {"pages": [{"at": "<cue>", "lines": [{"size": 110, "words": ["FINAL", "QUESTION?"]}],
                          "stamp": {"text": "STAMP", "at": "end"}}]},
}


def run(cmd, cwd=PROJECT):
    print("  $", " ".join(str(c) for c in cmd), flush=True)
    r = subprocess.run([str(c) for c in cmd], cwd=cwd)
    if r.returncode != 0:
        raise SystemExit(f"step failed: {' '.join(str(c) for c in cmd)}")


REAL_TEMPLATE = {
    "title": "Working Title",
    "style": "real", "kit": "<kit>",
    "tts": "comfy", "voice": "Narrator", "voice_fx": "hq", "tts_takes": 4, "tts_window": [33, 40], "tts_temperature": 0.8,
    "voice_design": "A friendly, natural American man in his early thirties, talking to a friend across the table. Warm, "
                    "bright and genuinely curious, with a light smile in his voice. Conversational, not an announcer.",
    "direction": "Simple, friendly and clear, like explaining to a curious 12-year-old. Relaxed pace, short sentences, "
                 "a little playful, warm payoff at the end.",
    "tempo": 1.0, "tail": 1.8, "captionSize": 90, "captionWords": 3, "captionChars": 14,
    "music": {"engine": "ace", "file": "audio/music/score.mp3", "seconds": 46, "bpm": 104, "key": "D minor", "db": -16,
              "prompt": "instrumental, <mood and instruments>, cinematic, no vocals"},
    "sfx_ai": True,
    "sfx": {"whoosh": "Soft airy cinematic whoosh, one-shot", "stamp": "Deep soft cinematic impact hit, one-shot",
            "riser": "Short rising shimmer build-up, half a second, one-shot", "ding": "Soft warm glass chime, one-shot",
            "blip": "Tiny soft UI tick, one-shot"},
    "scenes": [{"type": "hook", "at": "start"}, {"type": "<scene>", "at": "<phrase>-0.1", "tr": "whip"}],
}
UPLOAD_TEMPLATE = """Title: <title, 100 characters at most> #shorts
Category: 27

Description:
<two or three plain sentences that answer the question>

Rendered entirely in code (a physically based raymarcher, no AI video). AI-generated narration.
#howitworks #shorts

Sources (checked <date>):
- <publisher, title>: <link>
"""


def new_short(name, board=False):
    """Scaffold a Short. Default is the house `real` style; --board gives the old evidence-board template."""
    d = PROJECT / "shorts" / name
    if d.exists():
        raise SystemExit(f"{d} already exists")
    (d / "audio" / "music").mkdir(parents=True)
    (d / "out").mkdir()
    (d / "script.txt").write_text("", encoding="utf-8")
    if board:
        (d / "short.json").write_text(json.dumps(TEMPLATE, indent=2), encoding="utf-8")
        print(f"created {d}\n  1. write script.txt   2. python engine/tools/make.py shorts/{name} voice vo align"
              f"\n  3. fill short.json using the cues from audio/words.json   4. python engine/tools/make.py shorts/{name}")
        return
    kit = name.split("-")[0]
    spec = dict(REAL_TEMPLATE, kit=kit)
    (d / "short.json").write_text(json.dumps(spec, indent=1), encoding="utf-8")
    (d / "upload.txt").write_text(UPLOAD_TEMPLATE, encoding="utf-8")
    print(f"created {d} (real style, kit '{kit}')\n"
          f"  1. write script.txt (85-106 words) and fill in upload.txt\n"
          f"  2. python engine/tools/make.py shorts/{name} voice vo align\n"
          f"  3. write engine/web/js/rl-{kit}.js (copy a recent kit such as rl-jet.js) and the scenes in short.json\n"
          f"  4. W=540 node engine/tools/snap.js shorts/{name}   then read out/sheet.jpg\n"
          f"  5. python engine/tools/make.py shorts/{name}         full build with all checks\n"
          f"See docs/REAL_WORKFLOW.md.")


def review(d, force):
    """Paid critique of the contact sheet (text legible, unlike a 360p video) + the mix, with the free check report as context."""
    if subprocess.run([sys.executable, TOOLS / "check.py", d], cwd=PROJECT).returncode != 0 and not force:
        raise SystemExit("check found failures (out/check.txt); fix them first or pass --force to pay for a review anyway")
    sheet = d / "out" / "sheet.jpg"
    if not sheet.exists():
        raise SystemExit("no out/sheet.jpg: run the snaps step first")
    times = sorted(float(p.stem[1:]) for p in (d / "out" / "snaps").glob("t*.jpg"))
    audio = d / "out" / "review.mp3"
    run(["ffmpeg", "-y", "-v", "error", "-i", d / "audio" / "mix.wav", "-ac", "1", "-b:a", "96k", audio])
    words = " ".join(w["w"] for w in json.loads((d / "audio" / "words.json").read_text(encoding="utf-8")))
    prompt = (f"Critique this YouTube Short (1080x1920 evidence-board explainer). The image is a contact sheet of stills, "
              f"left-to-right then top-to-bottom, taken at {', '.join(f'{t:.1f}s' for t in times)}. The audio is the final mix. "
              f"Narration script: {words}\n\nAutomatic checks already ran:\n{(d / 'out' / 'check.txt').read_text(encoding='utf-8')}\n"
              "Judge what the checks cannot: is every card's text legible and is it clear what each still is showing? Does each still "
              "match what the narration says at that time? Is the narration clear over music and effects? Is the hook strong? "
              "Give timestamps for each problem, a concrete fix, and a 1-10 score.")
    run([sys.executable, TOOLS / "judge.py", prompt, sheet, audio])


def main():
    if len(sys.argv) >= 3 and sys.argv[1] == "new":
        return new_short(sys.argv[2], board="--board" in sys.argv)
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    d = Path(sys.argv[1]).resolve()
    args = [a for a in sys.argv[2:] if not a.startswith("--")]
    force = "--force" in sys.argv
    steps = args or STEPS
    unknown = [s for s in steps if s not in STEPS + ["clip", "review"]]
    if unknown:
        raise SystemExit(f"unknown steps {unknown}; valid: {STEPS + ['clip', 'review']}")
    spec = json.loads((d / "short.json").read_text(encoding="utf-8"))
    py, node = sys.executable, shutil.which("node") or "node"
    total = time.time()
    for step in [s for s in STEPS + ["clip", "review"] if s in steps]:
        t0 = time.time()
        print(f"== {step}", flush=True)
        if step == "preflight":
            run([py, TOOLS / "preflight.py", d])
        elif step == "voice":
            take = d / "audio" / "takes" / f"{spec.get('voice', 'Charon')}.wav"
            if take.exists() and not force:
                print(f"  exists: {take.name} (--force to regenerate)")
            else:
                run([py, TOOLS / "tts.py", d])
        elif step == "vo":
            run([py, TOOLS / "edit_vo.py", d])
        elif step == "align":
            run([py, TOOLS / "align.py", d])
        elif step == "broll":
            if spec.get("clips"):
                run([py, TOOLS / "broll.py", d] + (["--force"] if force else []))
            else:
                print("  no clips in short.json")
        elif step == "music":
            m = spec.get("music") or {}
            todo = {tr["file"] for tr in m.get("tracks", []) if tr.get("prompt")} if m.get("tracks") else {m.get("file")} - {None}
            todo = [f for f in todo if not (d / f).exists()]
            if not todo:
                print("  exists or not configured")
            for f in sorted(todo):
                run([py, TOOLS / "music.py", d, Path(f).stem])
        elif step == "events":
            run([node, TOOLS / "events.js", d])
        elif step == "sfx":
            if spec.get("sfx_ai"):
                run([py, TOOLS / "sfx_ai.py", d] + (["--force"] if force else []))
            else:
                print("  off (short.json sfx_ai: true turns it on)")
        elif step == "mix":
            run([py, TOOLS / "mix.py", d])
        elif step == "check":  # report only: warnings shouldn't block a render you want to eyeball
            subprocess.run([py, TOOLS / "check.py", d], cwd=PROJECT)
        elif step == "layout":  # report only, like check; youtube.py refuses to upload while it has a FAIL
            if spec.get("style") == "real":
                subprocess.run([node, TOOLS / "layout.js", d], cwd=PROJECT)
            else:
                print("  real style only")
        elif step == "qc":
            subprocess.run([py, TOOLS / "qc.py", d], cwd=PROJECT)
        elif step == "snaps":
            run([node, TOOLS / "snap.js", d])
        elif step == "render":
            run([node, TOOLS / "render.js", d, str(spec.get("width", 1080)), d / "out" / f"{d.name}.mp4"])
        elif step == "clip":  # quick look at real motion without waiting for the whole film
            os.environ.setdefault("FROM", "0")
            os.environ.setdefault("TO", str(float(os.environ["FROM"]) + 15))
            run([node, TOOLS / "render.js", d, str(spec.get("width", 1080)), d / "out" / f"{d.name}_clip.mp4"])
        elif step == "review":
            review(d, force)
        print(f"   {step} done in {time.time() - t0:.0f}s", flush=True)
    print(f"all done in {time.time() - total:.0f}s")


if __name__ == "__main__":
    main()
