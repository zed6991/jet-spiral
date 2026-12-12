"""Record a finished episode in logs/ledger.jsonl so trends.py does not repeat its stories.
Usage: python engine/tools/ledger.py shorts/<name>     (reads plan.json and out/youtube.json)"""
import json
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LEDGER = ROOT / "logs" / "ledger.jsonl"


def main():
    d = Path(sys.argv[1]).resolve()
    plan = json.loads((d / "plan.json").read_text(encoding="utf-8"))
    yt = d / "out" / "youtube.json"
    up = json.loads(yt.read_text(encoding="utf-8")) if yt.exists() else {}
    row = {"ts": time.time(), "name": d.name, "headlines": [s["headline"] for s in plan["stories"]],
           "links": [s["link"] for s in plan["stories"]], "video_id": up.get("id"), "url": up.get("url"),
           "privacy": up.get("privacy")}
    LEDGER.parent.mkdir(exist_ok=True)
    with LEDGER.open("a", encoding="utf-8") as f:
        f.write(json.dumps(row) + "\n")
    print("ledger:", d.name)


if __name__ == "__main__":
    main()
