"""Shared paths/helpers for the engine's Python tools. Every tool takes the short's folder as argv[1]."""
import json
import sys
from pathlib import Path

ENGINE = Path(__file__).resolve().parent.parent
PROJECT = ENGINE.parent
VO_OFFSET = 0.15  # narration starts this far into the video (align.py and mix.py must agree)


def short_dir(argv=None) -> Path:
    argv = sys.argv if argv is None else argv
    if len(argv) < 2:
        raise SystemExit(f"usage: python {Path(argv[0]).name} <shortDir> ...")
    d = Path(argv[1]).resolve()
    if not (d / "short.json").exists():
        raise SystemExit(f"{d} has no short.json")
    return d


def load_spec(d: Path) -> dict:
    return json.loads((d / "short.json").read_text(encoding="utf-8"))


def load_key() -> str:
    for line in (PROJECT / ".env").read_text(encoding="utf-8").splitlines():
        if line.startswith("OPENROUTER_API_KEY="):
            return line.split("=", 1)[1].strip().strip('"')
    raise SystemExit("OPENROUTER_API_KEY missing from .env")
