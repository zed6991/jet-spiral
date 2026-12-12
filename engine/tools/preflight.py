"""Checks the files a person writes, before any time is spent on voice or rendering.
Usage: python engine/tools/preflight.py <shortDir>     Writes out/preflight.txt; exit 1 on a FAIL.
House rules for the real style are in CLAUDE.md (narration recipe, upload.txt)."""
import re
import sys

from common import ENGINE, load_spec, short_dir

WORDS = (85, 106)
DATED = re.compile(r"\b(today|tonight|yesterday|tomorrow|this (week|month|morning))\b", re.I)


def main():
    d = short_dir()
    spec = load_spec(d)
    real = spec.get("style") == "real"
    fails, warns = [], []

    script = (d / "script.txt").read_text(encoding="utf-8").strip() if (d / "script.txt").exists() else ""
    n = len(script.split())
    if not script:
        fails.append("script.txt is missing or empty")
    elif real and not WORDS[0] <= n <= WORDS[1]:
        warns.append(f"script is {n} words, house range is {WORDS[0]}-{WORDS[1]} (35-40 s)")
    for m in DATED.finditer(script):
        warns.append(f'script says "{m.group(0)}": the Short may publish days later, put the date on screen instead')
    long_sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", script) if len(s.split()) > 22]
    for s in long_sentences[:3]:
        warns.append(f'sentence over 22 words: "{s[:60]}..."')

    if real:
        kit = spec.get("kit")
        if not kit:
            fails.append('short.json has no "kit"')
        elif not (ENGINE / "web" / "js" / f"rl-{kit}.js").exists():
            fails.append(f"kit file engine/web/js/rl-{kit}.js does not exist")
        if not spec.get("scenes"):
            fails.append('short.json has no "scenes"')
        if spec.get("tempo", 1.0) > 1.02:
            warns.append(f'tempo {spec["tempo"]} feels rushed, house value is 1.0')
        if "fps" in spec and spec["fps"] < 60:
            warns.append(f'fps {spec["fps"]}: the house default is now 60 (remove "fps" from short.json)')

    up = d / "upload.txt"
    if not up.exists():
        warns.append("upload.txt is missing (needed before upload)")
    else:
        text = up.read_text(encoding="utf-8")
        title = re.search(r"^Title:\s*(.+)$", text, re.M)
        if not title:
            fails.append("upload.txt has no Title: line")
        elif len(title.group(1)) > 100:
            fails.append(f"upload.txt title is {len(title.group(1))} characters, YouTube allows 100")
        if real and not re.search(r"^Category:\s*27\s*$", text, re.M):
            warns.append("upload.txt should say Category: 27 (Education)")
        if not re.search(r"https?://", text):
            warns.append("upload.txt lists no source links")
        if "AI-generated narration" not in text:
            warns.append('upload.txt should disclose "AI-generated narration"')

    lines = [f"FAIL  {f}" for f in fails] + [f"WARN  {w}" for w in warns]
    lines.append(f"{len(fails)} failure(s), {len(warns)} warning(s)")
    (d / "out").mkdir(exist_ok=True)
    (d / "out" / "preflight.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print("\n".join(lines))
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
