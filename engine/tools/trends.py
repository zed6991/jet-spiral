"""Pick today's top world stories: many RSS feeds + Google Trends -> Claude clusters and ranks -> news.md for auto.py.
Usage: python engine/tools/trends.py <shortDir> [stories=4]
A story is only kept when at least MIN_OUTLETS independent outlets cover it (checked in code, not by the model) and it is not in
logs/ledger.jsonl from the last REPEAT_DAYS days. Rules (blocked topics, regions) live in engine/tools/topic_rules.json."""
import datetime
import email.utils
import json
import re
import sys
import time
import xml.etree.ElementTree as ET
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import news  # noqa: E402
from auto import PROJECT, llm, log  # noqa: E402

RULES = json.loads((Path(__file__).with_name("topic_rules.json")).read_text(encoding="utf-8"))
LEDGER = PROJECT / "logs" / "ledger.jsonl"
MIN_OUTLETS = RULES.get("min_outlets", 2)
REPEAT_DAYS = RULES.get("repeat_days", 7)

news.FEEDS.update(RULES["feeds"])


def items_of(root):
    """RSS <item> elements, also from RDF feeds (DW) where they carry a namespace."""
    return [e for e in root.iter() if e.tag.rsplit("}", 1)[-1] == "item"]


def field(it, name):
    for c in it:
        if c.tag.rsplit("}", 1)[-1] == name:
            return c.text or ""
    return ""


def stamp(it):
    """Publish time from RSS pubDate or RDF dc:date (ISO); 0 when missing."""
    try:
        if field(it, "pubDate"):
            return email.utils.parsedate_to_datetime(field(it, "pubDate")).timestamp()
        if field(it, "date"):
            return datetime.datetime.fromisoformat(field(it, "date").replace("Z", "+00:00")).timestamp()
    except Exception:
        pass
    return 0


def collect():
    """Every recent headline from every feed, numbered, with its outlet."""
    items, seen = [], set()
    for src, url in news.FEEDS.items():
        try:
            root = ET.fromstring(news.get(url))
        except Exception as e:
            log(f"  {src}: {e}")
            continue
        for it in items_of(root):
            title = news.clean(field(it, "title"))
            key = re.sub(r"[^a-z]", "", title.lower())[:50]
            if not title or key in seen:
                continue
            seen.add(key)
            ts = stamp(it)
            if ts and time.time() - ts > 2 * 86400:
                continue
            items.append({"src": src, "title": title, "ts": ts, "summary": news.clean(field(it, "description"))[:300],
                          "link": field(it, "link").strip()})
    for i, it in enumerate(items):
        it["id"] = i
    return items


def trending_searches():
    """Google Trends daily trending searches per country (a hint of what people look up). Failures are fine."""
    out = {}
    for geo in RULES.get("trends_geos", []):
        try:
            root = ET.fromstring(news.get(f"https://trends.google.com/trending/rss?geo={geo}"))
            out[geo] = [news.clean(i.findtext("title")) for i in root.iter("item")][:15]
        except Exception as e:
            log(f"  trends {geo}: {e}")
    return out


def recent_ledger():
    if not LEDGER.exists():
        return []
    cut = time.time() - REPEAT_DAYS * 86400
    rows = [json.loads(l) for l in LEDGER.read_text(encoding="utf-8").splitlines() if l.strip()]
    return [h for r in rows if r.get("ts", 0) >= cut for h in r.get("headlines", [])]


PICK_SCHEMA = {"type": "object", "required": ["stories"], "properties": {"stories": {"type": "array", "items": {
    "type": "object", "required": ["headline", "region", "item_ids", "why"],
    "properties": {"headline": {"type": "string"}, "region": {"type": "string"},
                   "item_ids": {"type": "array", "items": {"type": "integer"}}, "why": {"type": "string"}}}}}}

PICKER = """You are the news editor for a viral YouTube Shorts series "What's happening in the world right now".
From the numbered headlines, group items that report the SAME event into stories and choose the stories most people around the
world would want to hear about today. Prefer stories in different regions and a mix of topics. Use the Google Trends lists only as
a hint of what people are looking up. Each story must list the ids of every headline that reports it. Return the best candidates
in order, best first. Blocked: %s. Do not pick anything in the already-covered list unless there is a clearly new development."""


def main():
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    d = Path(sys.argv[1]).resolve()
    d.mkdir(parents=True, exist_ok=True)
    want = int(sys.argv[2]) if len(sys.argv) > 2 else 4
    items = collect()
    if len(items) < 10:
        raise SystemExit(f"only {len(items)} headlines fetched; network or feeds down, not publishing")
    trends = trending_searches()
    covered = recent_ledger()
    user = ("Headlines:\n" + "\n".join(f"[{i['id']}] ({i['src']}) {i['title']} - {i['summary'][:160]}" for i in items) +
            "\n\nGoogle Trends:\n" + "\n".join(f"{g}: {', '.join(t)}" for g, t in trends.items()) +
            "\n\nAlready covered in the last %d days:\n%s" % (REPEAT_DAYS, "\n".join(covered) or "(none)") +
            f"\n\nReturn {want + 4} candidates.")
    cands = llm(PICKER % ", ".join(RULES.get("blocked", [])), user, PICK_SCHEMA, 0.2)["stories"]

    byid = {i["id"]: i for i in items}
    kept, regions = [], set()
    for c in cands:
        ids = [i for i in c["item_ids"] if i in byid]
        outlets = {byid[i]["src"] for i in ids}
        if len(outlets) < MIN_OUTLETS:
            log(f"  drop (only {len(outlets)} outlet): {c['headline'][:70]}")
            continue
        if c["region"] in regions and len(kept) < want - 1 and len(cands) > want + 1:
            log(f"  defer (region repeat {c['region']}): {c['headline'][:70]}")
            continue
        regions.add(c["region"])
        kept.append({**c, "ids": ids, "outlets": sorted(outlets)})
        if len(kept) == want:
            break
    if len(kept) < 3:
        raise SystemExit(f"only {len(kept)} multi-outlet stories found; need 3. Not publishing today.")

    out = [f"# News digest ({time.strftime('%d %b %Y %H:%M')})", "",
           "Only use facts stated here. Each story was reported by the outlets listed. Ranked best first.", ""]
    for n, s in enumerate(kept, 1):
        out += [f"## {n}. {s['headline']}", f"- Region: {s['region']}; reported by: {', '.join(s['outlets'])}",
                f"- Why it matters today: {s['why']}"]
        for i in s["ids"][:4]:
            it = byid[i]
            out += [f"- [{it['src']}] {it['title']}", f"  - Summary: {it['summary']}",
                    f"  - Excerpt: {news.excerpt(it['link']) or '(not available)'}" if it["link"] else "",
                    f"  - Link: {it['link']}"]
        out.append("")
        print(f"  {n}. {s['headline'][:80]}  [{', '.join(s['outlets'])}]")
    (d / "news.md").write_text("\n".join(out), encoding="utf-8")
    (d / "trends.json").write_text(json.dumps({"stories": kept}, indent=1), encoding="utf-8")
    print(f"{len(kept)} stories -> {d / 'news.md'}")


if __name__ == "__main__":
    main()
