"""Free news digest for script writing: world RSS feeds -> <shortDir>/news.md (headline, date, summary, article excerpt, link).
Usage: python engine/tools/news.py <shortDir> [maxItems=14]
The digest is the ONLY fact source the local writer model may use, so every number on screen traces to a real report."""
import email.utils
import html
import re
import sys
import time
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

FEEDS = {
    "BBC World": "https://feeds.bbci.co.uk/news/world/rss.xml",
    "NPR World": "https://feeds.npr.org/1004/rss.xml",
    "Al Jazeera": "https://www.aljazeera.com/xml/rss/all.xml",
}
UA = {"User-Agent": "Mozilla/5.0 (Macintosh) one-shot-video news digest"}


def get(url, timeout=20):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout).read().decode("utf-8", "replace")


def clean(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s or ""))).strip()


def excerpt(url, chars=1600):
    """First paragraphs of the article (plain <p> text); empty if the page can't be read."""
    try:
        page = get(url, 15)
    except Exception:
        return ""
    paras = [clean(p) for p in re.findall(r"<p[^>]*>(.*?)</p>", page, re.S)]
    paras = [p for p in paras if len(p) > 60 and "cookie" not in p.lower()]
    return " ".join(paras)[:chars]


def main():
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    d = Path(sys.argv[1]).resolve()
    d.mkdir(parents=True, exist_ok=True)
    limit = int(sys.argv[2]) if len(sys.argv) > 2 else 14
    items, seen = [], set()
    for src, url in FEEDS.items():
        try:
            root = ET.fromstring(get(url))
        except Exception as e:
            print(f"  {src}: {e}")
            continue
        for it in root.iter("item"):
            title = clean(it.findtext("title"))
            key = re.sub(r"[^a-z]", "", title.lower())[:50]
            if not title or key in seen:
                continue
            seen.add(key)
            when = it.findtext("pubDate")
            ts = email.utils.parsedate_to_datetime(when).timestamp() if when else 0
            items.append({"src": src, "title": title, "ts": ts, "date": time.strftime("%d %b %Y", time.localtime(ts)) if ts else "",
                          "summary": clean(it.findtext("description")), "link": (it.findtext("link") or "").strip()})
    items = [i for i in items if time.time() - i["ts"] < 3 * 86400] or items  # last 3 days when dated
    # interleave sources so one feed can't crowd out the others, newest first within each
    by = {s: sorted([i for i in items if i["src"] == s], key=lambda i: -i["ts"]) for s in FEEDS}
    picked = []
    while len(picked) < limit and any(by.values()):
        for s in FEEDS:
            if by[s] and len(picked) < limit:
                picked.append(by[s].pop(0))
    out = [f"# News digest ({time.strftime('%d %b %Y %H:%M')})", "",
           "Only use facts stated here. Each item: source, date, headline, summary, article excerpt, link.", ""]
    for n, i in enumerate(picked, 1):
        ex = excerpt(i["link"]) if i["link"] else ""
        out += [f"## {n}. {i['title']}", f"- {i['src']}, {i['date']}", f"- Summary: {i['summary']}",
                f"- Excerpt: {ex or '(not available)'}", f"- Link: {i['link']}", ""]
        print(f"  {n:2}. [{i['src']}] {i['title'][:90]}")
    (d / "news.md").write_text("\n".join(out), encoding="utf-8")
    print(f"{len(picked)} stories -> {d / 'news.md'}")


if __name__ == "__main__":
    main()
