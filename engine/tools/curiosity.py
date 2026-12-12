"""Raw material for /trend-short: what people are curious about right now, what we've already made, and the next free slots.

  python engine/tools/curiosity.py [out.json]      default out: shorts/_briefs/<today>-candidates.json (also prints a digest)

Sources (all free, no keys; a source that fails is skipped and noted):
  - Google Trends daily trending searches (RSS) for the geos in topic_rules.json, with traffic and a news headline each
  - Wikipedia's most-viewed English articles yesterday (Wikimedia REST API)
  - Reddit top posts this week in question/curiosity subs (explainlikeimfive, askscience, todayilearned, ...)
Plus: titles of every Short already in shorts/ (to avoid repeats) and the next free 14:00Z publish dates
(from every shorts/*/out/youtube.json publishAt).
The model does the judging (see .claude/skills/trend-short/SKILL.md); this script only gathers facts.
"""
import datetime as dt
import json
import re
import sys
import time
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
RULES = json.loads((Path(__file__).with_name("topic_rules.json")).read_text(encoding="utf-8"))
UA = {"User-Agent": "Mozilla/5.0 (Macintosh) one-shot-video curiosity digest"}
SUBS = ["explainlikeimfive", "askscience", "todayilearned", "NoStupidQuestions", "interestingasfuck", "science"]
WIKI_SKIP = re.compile(r"^(Main_Page|Special:|Wikipedia:|Portal:|File:|Help:|Talk:|Template:|Category:|User:|-|XXX)", re.I)


def get(url: str, timeout=20) -> str:
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout).read().decode("utf-8", "replace")


def tag(e) -> str:
    return e.tag.rsplit("}", 1)[-1]


def google_trends(errors: list) -> list:
    out = []
    for geo in RULES.get("trends_geos", ["US"]):
        try:
            root = ET.fromstring(get(f"https://trends.google.com/trending/rss?geo={geo}"))
        except Exception as e:
            errors.append(f"trends {geo}: {e}")
            continue
        for it in [e for e in root.iter() if tag(e) == "item"]:
            row = {"geo": geo, "query": "", "traffic": "", "news": []}
            for c in it.iter():
                t = tag(c)
                if t == "title" and not row["query"]:
                    row["query"] = (c.text or "").strip()
                elif t == "approx_traffic":
                    row["traffic"] = (c.text or "").strip()
                elif t == "news_item_title" and len(row["news"]) < 2:
                    row["news"].append(re.sub(r"\s+", " ", c.text or "").strip())
            if row["query"]:
                out.append(row)
    return out


def wikipedia_top(errors: list, n=60) -> list:
    errs = []
    for back in (1, 2):  # yesterday's list appears a few hours after midnight UTC
        d = dt.datetime.now(dt.timezone.utc).date() - dt.timedelta(days=back)
        try:
            js = json.loads(get(f"https://wikimedia.org/api/rest_v1/metrics/pageviews/top/en.wikipedia/all-access/{d:%Y/%m/%d}"))
            arts = js["items"][0]["articles"]
            return [{"date": str(d), "article": a["article"].replace("_", " "), "views": a["views"]}
                    for a in arts if not WIKI_SKIP.match(a["article"])][:n]
        except Exception as e:
            errs.append(f"wikipedia {d}: {e}")
    errors.extend(errs)
    return []


def reddit(errors: list, n=15) -> list:
    """Top posts this week via the public Atom feed (the JSON API blocks scripts). Atom carries no scores, so order = rank."""
    out = []
    for i, sub in enumerate(SUBS):
        time.sleep(7 if i else 0)  # Reddit returns 429 for rapid-fire feed requests
        root = None
        for wait in (0, 20):
            time.sleep(wait)
            try:
                root = ET.fromstring(get(f"https://www.reddit.com/r/{sub}/top/.rss?t=week&limit={n}"))
                break
            except Exception as e:
                err = e
        if root is None:
            errors.append(f"reddit {sub}: {err}")
            continue
        entries = [e for e in root if tag(e) == "entry"]
        for rank, en in enumerate(entries[:n], 1):
            title = next((c.text or "" for c in en if tag(c) == "title"), "").strip()
            if title:
                out.append({"sub": sub, "rank": rank, "title": title})
    return out


def made() -> list:
    rows = []
    for up in sorted(ROOT.glob("shorts/*/upload.txt")):
        m = re.search(r"^Title:\s*(.+)$", up.read_text(encoding="utf-8", errors="replace"), re.M)
        rows.append({"dir": up.parent.name, "title": re.sub(r"\s*#\w+", "", m.group(1)).strip() if m else ""})
    return rows


def free_slots(k=5) -> list:
    taken = set()
    for yj in ROOT.glob("shorts/*/out/youtube.json"):
        try:
            p = json.loads(yj.read_text()).get("publishAt")
        except Exception:
            continue
        if p:
            taken.add(p[:10])
    day, out = dt.datetime.now(dt.timezone.utc).date() + dt.timedelta(days=1), []
    while len(out) < k:
        if str(day) not in taken:
            out.append(f"{day}T14:00:00Z")
        day += dt.timedelta(days=1)
    return out


def main() -> None:
    today = dt.date.today()
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "shorts" / "_briefs" / f"{today}-candidates.json"
    errors: list = []
    data = {"date": str(today), "google_trends": google_trends(errors), "wikipedia_top": wikipedia_top(errors),
            "reddit": reddit(errors), "already_made": made(), "free_slots": free_slots(),
            "blocked": RULES.get("blocked", []), "errors": errors}
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")

    print(f"# Curiosity digest {today}  ->  {out.relative_to(ROOT) if out.is_relative_to(ROOT) else out}")
    print(f"free slots: {', '.join(data['free_slots'][:3])}")
    print(f"\n## Google Trends ({len(data['google_trends'])})")
    for r in data["google_trends"]:
        print(f"- [{r['geo']}] {r['query']} ({r['traffic']})" + (f" — {r['news'][0]}" if r["news"] else ""))
    print(f"\n## Wikipedia most viewed ({data['wikipedia_top'][0]['date'] if data['wikipedia_top'] else 'n/a'})")
    for r in data["wikipedia_top"][:40]:
        print(f"- {r['article']} ({r['views']:,})")
    print(f"\n## Reddit top this week ({len(data['reddit'])})")
    for r in sorted(data["reddit"], key=lambda r: r["rank"])[:50]:
        print(f"- r/{r['sub']} #{r['rank']}: {r['title'][:140]}")
    print(f"\n## Already made ({len(data['already_made'])}): " + "; ".join(r["title"] or r["dir"] for r in data["already_made"]))
    if errors:
        print("\n## Skipped sources\n" + "\n".join(f"- {e}" for e in errors))


if __name__ == "__main__":
    main()
