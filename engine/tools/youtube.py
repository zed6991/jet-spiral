"""Upload a finished Short to YouTube (Data API v3, stdlib only).

  python engine/tools/youtube.py login             sign in once (pick the Shorts channel), saves youtube_token.json
  python engine/tools/youtube.py shorts/<name>     out/<name>.mp4 + upload.txt -> out/youtube.json (private by default)
  python engine/tools/youtube.py publish shorts/<name> [public|unlisted|private]   change an uploaded Short's privacy
  python engine/tools/youtube.py schedule shorts/<name> 2026-10-29T13:00:00Z     move an uploaded Short's go-public time
  python engine/tools/youtube.py delete shorts/<name>                             delete the uploaded Short from YouTube
  PRIVACY=unlisted|public to change it; PUBLISH_AT=2026-10-13T13:00:00Z uploads private and lets YouTube make it
  public at that time (UTC); --force uploads again even if out/youtube.json exists.
  Refuses while out/check.txt, out/layout.txt or out/qc.txt has a FAIL line (SKIP_QC=1 overrides). VIDEO=<file> uploads another file.

upload.txt (written by auto.py): "Title: ..." line, then "Description:" block; the "Facts" block is turned into a
Sources list of its links. Vertical videos up to 3 min are classed as Shorts by YouTube automatically.

One-time setup: Google Cloud project -> enable "YouTube Data API v3" -> Google Auth Platform (External, add the channel's
Google account under Audience -> Test users) -> Clients -> "Desktop app" -> download the JSON to <repo>/client_secret.json.
The first upload opens a browser to sign in (pick the Shorts channel); the refresh token is kept in <repo>/youtube_token.json.
"""
import http.server
import json
import os
import re
import secrets
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import webbrowser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CLIENT = ROOT / "client_secret.json"
TOKEN = ROOT / "youtube_token.json"
# full YouTube scope (not just youtube.upload) so `publish` can change privacy; an upload-only token gets 403 there
SCOPE = "https://www.googleapis.com/auth/youtube"
TOKEN_URL = "https://oauth2.googleapis.com/token"


def client() -> dict:
    if not CLIENT.exists():
        raise SystemExit(f"missing {CLIENT.name}: download a 'Desktop app' OAuth client JSON from Google Cloud (see engine/tools/youtube.py)")
    c = json.loads(CLIENT.read_text())
    return c.get("installed") or c["web"]


def post_form(url: str, form: dict) -> dict:
    req = urllib.request.Request(url, urllib.parse.urlencode(form).encode())
    try:
        return json.loads(urllib.request.urlopen(req, timeout=60).read())
    except urllib.error.HTTPError as e:
        raise SystemExit(f"OAuth failed ({e.code}): {e.read().decode()[:300]}  (delete {TOKEN.name} and retry)")


def sign_in(c: dict) -> dict:
    state, got = secrets.token_urlsafe(16), {}

    class Handler(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            if q.get("state") == [state]:
                got.update({k: v[0] for k, v in q.items()})
            self.send_response(200)
            self.end_headers()
            self.wfile.write(b"Signed in. You can close this tab.")

        def log_message(self, *_):
            pass

    srv = http.server.HTTPServer(("127.0.0.1", 0), Handler)
    redirect = f"http://127.0.0.1:{srv.server_port}"
    url = "https://accounts.google.com/o/oauth2/v2/auth?" + urllib.parse.urlencode({
        "client_id": c["client_id"], "redirect_uri": redirect, "response_type": "code", "scope": SCOPE,
        "state": state, "access_type": "offline", "prompt": "consent"})
    print(f"sign in to YouTube in your browser (opening it now):\n{url}", flush=True)
    webbrowser.open(url)
    while "code" not in got and "error" not in got:
        srv.handle_request()
    if "error" in got:
        raise SystemExit(f"sign-in refused: {got['error']}")
    tok = post_form(TOKEN_URL, {"code": got["code"], "client_id": c["client_id"], "client_secret": c["client_secret"],
                                "redirect_uri": redirect, "grant_type": "authorization_code"})
    TOKEN.write_text(json.dumps({"refresh_token": tok["refresh_token"]}))
    TOKEN.chmod(0o600)
    return tok


def access_token() -> str:
    c = client()
    if not TOKEN.exists():
        return sign_in(c)["access_token"]
    rt = json.loads(TOKEN.read_text())["refresh_token"]
    return post_form(TOKEN_URL, {"refresh_token": rt, "client_id": c["client_id"], "client_secret": c["client_secret"],
                                 "grant_type": "refresh_token"})["access_token"]


def call(req: urllib.request.Request, timeout=60):
    try:
        return urllib.request.urlopen(req, timeout=timeout)
    except urllib.error.HTTPError as e:
        raise SystemExit(f"YouTube API {e.code}: {e.read().decode()[:500]}") from None


def upload(video: Path, meta: dict, token: str) -> str:
    size = video.stat().st_size
    start = call(urllib.request.Request(
        "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
        json.dumps(meta).encode(), method="POST",
        headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json; charset=UTF-8",
                 "X-Upload-Content-Type": "video/mp4", "X-Upload-Content-Length": str(size)}))
    t0 = time.time()
    with video.open("rb") as f:
        r = call(urllib.request.Request(start.headers["Location"], f, method="PUT",
                                        headers={"Content-Type": "video/mp4", "Content-Length": str(size)}), timeout=3600)
    print(f"sent {size / 1e6:.0f} MB in {time.time() - t0:.0f} s")
    return json.loads(r.read())["id"]


def set_thumbnail(vid: str, img: Path, token: str) -> None:
    """Best effort: a failed thumbnail never loses the upload (Shorts mostly show a video frame anyway)."""
    try:
        call(urllib.request.Request(f"https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId={vid}",
                                    img.read_bytes(), method="POST",
                                    headers={"Authorization": f"Bearer {token}", "Content-Type": "image/jpeg"}))
        print("thumbnail set")
    except BaseException as e:  # call() raises SystemExit on API errors
        print("thumbnail not set:", e)


def set_privacy(d: Path, privacy: str, token: str, publish_at: str | None = None) -> None:
    """videos.update replaces the whole status part, so the kids/synthetic-media flags are sent again."""
    done = d / "out" / "youtube.json"
    if not done.exists():
        raise SystemExit(f"{done.relative_to(ROOT)} missing: upload the Short first")
    info = json.loads(done.read_text())
    body = {"id": info["id"], "status": {"privacyStatus": privacy, "selfDeclaredMadeForKids": False, "containsSyntheticMedia": True}}
    if publish_at:  # scheduled: stays private until YouTube publishes it
        body["status"]["publishAt"] = publish_at
    call(urllib.request.Request("https://www.googleapis.com/youtube/v3/videos?part=status", json.dumps(body).encode(), method="PUT",
                                headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json; charset=UTF-8"}))
    info.update(privacy=privacy, publishAt=publish_at)
    done.write_text(json.dumps(info, indent=1) + "\n")
    print(info["url"], f"is now {privacy}" + (f", goes public {publish_at}" if publish_at else ""))


def metadata(d: Path) -> dict:
    text = (d / "upload.txt").read_text(encoding="utf-8")
    title = re.search(r"^Title:\s*(.+)$", text, re.M).group(1).strip()
    body = text.split("Description:", 1)[1].split("\nFacts", 1)[0].strip()
    links = list(dict.fromkeys(re.findall(r"\((https?://[^)\s]+)\)", text)))
    desc = body + ("\n\nSources:\n" + "\n".join(links) if links else "")
    desc = desc.replace("<", "").replace(">", "")  # YouTube rejects angle brackets in descriptions
    if len(title) > 100:
        raise SystemExit(f"title is {len(title)} chars; YouTube allows 100 (edit upload.txt)")
    tags = [t.lstrip("#") for t in re.findall(r"#\w+", body)]
    # the narration is an AI voice, so declare synthetic media up front instead of relying on someone to tick it
    status = {"privacyStatus": os.environ.get("PRIVACY", "private"), "selfDeclaredMadeForKids": False,
              "containsSyntheticMedia": True}
    if os.environ.get("PUBLISH_AT"):  # YouTube only schedules private videos; it flips them to public itself
        status.update(privacyStatus="private", publishAt=os.environ["PUBLISH_AT"])
    cat = re.search(r"^Category:\s*(\d+)", text, re.M)   # optional, e.g. 27 Education (default 25 News & Politics)
    return {"snippet": {"title": title, "description": desc[:5000], "categoryId": cat.group(1) if cat else "25", "tags": tags}, "status": status}


def main() -> None:
    if sys.argv[1] == "login":
        access_token()
        print("signed in:", TOKEN.name)
        return
    if sys.argv[1] == "schedule":
        set_privacy(Path(sys.argv[2]).resolve(), "private", access_token(), sys.argv[3])
        return
    if sys.argv[1] == "delete":
        done = Path(sys.argv[2]).resolve() / "out" / "youtube.json"
        vid = json.loads(done.read_text())["id"]
        call(urllib.request.Request(f"https://www.googleapis.com/youtube/v3/videos?id={vid}", method="DELETE",
                                    headers={"Authorization": f"Bearer {access_token()}"}))
        done.unlink()
        print("deleted", vid)
        return
    if sys.argv[1] == "publish":
        privacy = sys.argv[3] if len(sys.argv) > 3 else "public"
        if privacy not in ("public", "unlisted", "private"):
            raise SystemExit("privacy must be public, unlisted or private")
        set_privacy(Path(sys.argv[2]).resolve(), privacy, access_token())
        return
    d = Path(sys.argv[1]).resolve()
    done = d / "out" / "youtube.json"
    if done.exists() and "--force" not in sys.argv:
        print("already uploaded:", json.loads(done.read_text())["url"])
        return
    video = Path(os.environ["VIDEO"]).resolve() if os.environ.get("VIDEO") else d / "out" / f"{d.name}.mp4"
    big = d / "out" / f"{d.name}_1440.mp4"   # render.js UPSCALE=1440 master: earns a 1440p stream on YouTube
    if not video.exists():
        raise SystemExit(f"no {video}: render the Short first")
    if not os.environ.get("VIDEO") and big.exists() and big.stat().st_mtime >= video.stat().st_mtime:
        video = big
    # quality gate: a FAIL in any report (audio check, text layout, finished-video check) blocks the upload
    failed = [f"{r}: {line[6:]}" for r in ("preflight.txt", "check.txt", "layout.txt", "qc.txt") if (d / "out" / r).exists()
              for line in (d / "out" / r).read_text(encoding="utf-8").splitlines() if line.startswith("FAIL")]
    if failed and os.environ.get("SKIP_QC") != "1":
        raise SystemExit("not uploading, quality checks failed (SKIP_QC=1 to upload anyway):\n  " + "\n  ".join(failed))
    meta = metadata(d)
    token = access_token()
    vid = upload(video, meta, token)
    if (d / "out" / "thumb.jpg").exists():
        set_thumbnail(vid, d / "out" / "thumb.jpg", token)
    url = f"https://youtube.com/shorts/{vid}"
    done.write_text(json.dumps({"id": vid, "url": url, "privacy": meta["status"]["privacyStatus"],
                                "publishAt": meta["status"].get("publishAt")}, indent=1) + "\n")
    print(url, f"({meta['status']['privacyStatus']}" + (f", goes public {meta['status']['publishAt']})" if meta["status"].get("publishAt") else ")"))


if __name__ == "__main__":
    main()
