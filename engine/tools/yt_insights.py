"""Pull channel insights (read-only): Data API stats for every upload + YouTube Analytics reports -> JSON.

  python engine/tools/yt_insights.py [out.json]     first run opens a browser to sign in (pick the Shorts channel)

Uses its own refresh token (<repo>/youtube_analytics_token.json) so the upload token is untouched. Needs
"YouTube Analytics API" enabled in the same Google Cloud project as client_secret.json.
Analytics numbers lag ~2-3 days; the Data API view counts are live.
"""
import datetime as dt
import json
import sys
import urllib.parse
import urllib.request

import youtube as yt

yt.TOKEN = yt.ROOT / "youtube_analytics_token.json"
yt.SCOPE = "https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/yt-analytics.readonly"


def get(base: str, token: str, **q) -> dict:
    req = urllib.request.Request(f"{base}?{urllib.parse.urlencode(q)}", headers={"Authorization": f"Bearer {token}"})
    return json.loads(yt.call(req).read())


def data(path, token, **q):
    return get(f"https://www.googleapis.com/youtube/v3/{path}", token, **q)


def report(token, ch_id, start, end, **q):
    try:
        r = get("https://youtubeanalytics.googleapis.com/v2/reports", token, ids=f"channel=={ch_id}",
                startDate=start, endDate=end, **q)
    except SystemExit as e:  # one failing report (e.g. unsupported dimension) shouldn't sink the rest
        return {"error": str(e)[:300]}
    cols = [h["name"] for h in r.get("columnHeaders", [])]
    return [dict(zip(cols, row)) for row in r.get("rows", [])]


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else str(yt.ROOT / "insights.json")
    token = yt.access_token()
    ch = data("channels", token, part="snippet,statistics,contentDetails", mine="true")["items"][0]
    ch_id, uploads = ch["id"], ch["contentDetails"]["relatedPlaylists"]["uploads"]

    ids, page = [], None
    while True:
        q = {"part": "contentDetails", "playlistId": uploads, "maxResults": 50, **({"pageToken": page} if page else {})}
        r = data("playlistItems", token, **q)
        ids += [i["contentDetails"]["videoId"] for i in r["items"]]
        page = r.get("nextPageToken")
        if not page:
            break
    videos = []
    for i in range(0, len(ids), 50):
        r = data("videos", token, part="snippet,statistics,contentDetails,status", id=",".join(ids[i:i + 50]))
        videos += [{"id": v["id"], "title": v["snippet"]["title"], "published": v["snippet"]["publishedAt"],
                    "duration": v["contentDetails"]["duration"], "privacy": v["status"]["privacyStatus"],
                    **{k: int(x) for k, x in v["statistics"].items() if k != "favoriteCount"}} for v in r["items"]]

    end = dt.date.today().isoformat()
    since = ch["snippet"]["publishedAt"][:10]
    d28 = (dt.date.today() - dt.timedelta(days=28)).isoformat()
    vid_metrics = "views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,likes,shares,comments,subscribersGained"
    res = {
        "pulled": dt.datetime.now().isoformat(timespec="minutes"),
        "channel": {"id": ch_id, "title": ch["snippet"]["title"], "created": since,
                    **{k: int(x) for k, x in ch["statistics"].items() if k != "hiddenSubscriberCount"}},
        "videos": videos,
        "by_video": report(token, ch_id, since, end, dimensions="video", metrics=vid_metrics, sort="-views", maxResults=200),
        "daily": report(token, ch_id, d28, end, dimensions="day", metrics="views,estimatedMinutesWatched,subscribersGained", sort="day"),
        "traffic": report(token, ch_id, since, end, dimensions="insightTrafficSourceType", metrics="views,estimatedMinutesWatched", sort="-views"),
        "content_type": report(token, ch_id, since, end, dimensions="creatorContentType", metrics="views,estimatedMinutesWatched,averageViewPercentage"),
        "country": report(token, ch_id, since, end, dimensions="country", metrics="views", sort="-views", maxResults=10),
        "age_gender": report(token, ch_id, since, end, dimensions="ageGroup,gender", metrics="viewerPercentage"),
        "device": report(token, ch_id, since, end, dimensions="deviceType", metrics="views", sort="-views"),
    }
    open(out, "w").write(json.dumps(res, indent=1))
    print(f"{len(videos)} videos, {res['channel'].get('viewCount')} channel views -> {out}")
    for k in ("by_video", "daily", "traffic", "content_type", "country", "age_gender", "device"):
        v = res[k]
        print(f"  {k}: {v['error'][:160] if isinstance(v, dict) else f'{len(v)} rows'}")


if __name__ == "__main__":
    main()
