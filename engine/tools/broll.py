"""B-roll finder: short snippets of YouTube footage for each beat of a short, picked by a local vision model.

  python engine/tools/broll.py <shortDir> [clipId ...] [--force] [--reframe]   (--reframe: re-cut the same source moment)

short.json "clips": [{ "id", "at": cue, "q": [search, ...], "want": "what the shot should show", "x"?: 0-1 crop centre,
                       "pick"?: {"id": youtubeId, "t": seconds} (skip the search), "slow"?: 0.5-1 playback speed }]
Each clip lasts until the next clip's "at" (the last one until the end of the narration + tail).

Per clip: search YouTube (yt-dlp) -> drop risky sources (films, music videos, sports, TV networks, very long or very short
uploads, videos already used) -> score the storyboard thumbnails of the top candidates with the local Ollama vision model
-> download only a few seconds around the best moment (no audio) -> trim to one continuous shot -> confirm a full-res
frame with the model -> crop to 9:16 and write a JPEG frame sequence to broll/<id>/ for the "reel" style.
broll/manifest.json keeps the source of every clip (credits for the upload description); out/broll_sheet.jpg shows the picks.

Safety rules (from the owner): snippets of 1.5-3 s, original audio never used, one snippet per source video, no back-to-back
clips from the same channel, skip films / music videos / sports broadcasts / big TV networks.
"""
import base64
import json
import re
import subprocess
import sys
import tempfile
import time
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

OLLAMA = "http://localhost:11434/api/chat"
MODEL = "qwen3.6-moe-uncensored"
FPS = 30
OUT_W, OUT_H = 1080, 1920
MAX_CANDIDATES = 4          # storyboards scored per clip
PAGES_PER_VIDEO = 2         # storyboard pages (5x5 thumbnails, ~50 s each) scanned per video
MIN_SCORE = 6               # 0-10: below this a candidate is rejected
BLOCK_TITLE = re.compile(r"trailer|official (music )?video|lyric|\bmv\b|full (movie|episode)|movie clip|scene\b|highlights|"
                         r"reaction|podcast|interview|live stream|livestream|#shorts|tutorial|review|how to|\bfix\b|gameplay|walkthrough|playthrough|\bmod\b|resident evil|minecraft|fortnite|gta", re.I)
BLOCK_CHANNEL = re.compile(r"\b(cnn|bbc|fox|nbc|abc|cbs|msnbc|sky news|espn|nfl|nba|fifa|uefa|warner|disney|netflix|hbo|"
                           r"marvel|sony pictures|universal|paramount|movieclips|vevo|al jazeera|reuters|associated press|"
                           r"9 news|7news|10 news|sbs|bloomberg|cnbc|wsj|new york times)\b", re.I)
VCODEC = "bv*[height<=2160][height>=1080][vcodec^=vp9]/bv*[height<=2160][height>=1080][vcodec^=vp09]/bv*[height>=1080][vcodec^=avc1]"


def log(*a):
    print(*a, flush=True)


def ytdlp(*args, timeout=120):
    r = subprocess.run(["yt-dlp", "--no-warnings", *args], capture_output=True, text=True, timeout=timeout)
    if r.returncode != 0:
        raise RuntimeError(r.stderr.strip().splitlines()[-1] if r.stderr.strip() else "yt-dlp failed")
    return r.stdout


def ask_vision(prompt, images, schema_hint):
    """One JSON answer from the local vision model (thinking off: fast, and scores don't need reasoning)."""
    body = {"model": MODEL, "stream": False, "think": False, "format": "json", "options": {"temperature": 0, "num_ctx": 8192},
            "messages": [{"role": "user", "content": prompt + "\nAnswer with JSON only: " + schema_hint,
                          "images": [base64.b64encode(i).decode() for i in images]}]}
    req = urllib.request.Request(OLLAMA, json.dumps(body).encode(), {"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=300) as r:
        txt = json.loads(r.read())["message"]["content"]
    m = re.search(r"\{.*\}", txt, re.S)
    return json.loads(m.group(0)) if m else {}


def jpeg(img, q=88):
    from io import BytesIO
    b = BytesIO()
    img.convert("RGB").save(b, "JPEG", quality=q)
    return b.getvalue()


# ---------------------------------------------------------------- search + storyboards

def search(queries, used_ids):
    seen, out = set(), []
    for q in queries:
        try:
            data = json.loads(ytdlp(f"ytsearch10:{q}", "--flat-playlist", "-J"))
        except Exception as e:
            log(f"    search failed ({q}): {e}")
            continue
        for e in data.get("entries") or []:
            vid, title, chan, dur = e.get("id"), e.get("title") or "", e.get("channel") or "", e.get("duration") or 0
            if not vid or vid in seen or vid in used_ids:
                continue
            seen.add(vid)
            if not 20 <= dur <= 1500 or BLOCK_TITLE.search(title) or BLOCK_CHANNEL.search(chan):
                continue
            out.append({"id": vid, "title": title, "channel": chan, "duration": dur, "q": q})
    return out


def storyboard(info):
    """[(page image, [tile start seconds])] for a few pages spread over the video, skipping the first/last 5%."""
    sb = next((f for f in info["formats"] if f["format_id"] == "sb0"), None) or \
        next((f for f in info["formats"] if f["format_id"].startswith("sb")), None)
    if not sb:
        return []
    rows, cols, frags = sb["rows"], sb["columns"], sb["fragments"]
    per = 1 / sb["fps"] if sb.get("fps") else frags[0]["duration"] / (rows * cols)
    starts, t = [], 0.0
    for f in frags:
        starts.append(t)
        t += f["duration"]
    n = len(frags)
    pick = sorted({int(round(i)) for i in np.linspace(0, n - 1, min(PAGES_PER_VIDEO, n))})
    pages = []
    for i in pick:
        try:
            raw = urllib.request.urlopen(frags[i]["url"], timeout=30).read()
        except Exception:
            continue
        from io import BytesIO
        img = Image.open(BytesIO(raw)).convert("RGB")
        times = [starts[i] + k * per for k in range(rows * cols)]
        pages.append((img, rows, cols, times))
    return pages


def label_grid(img, rows, cols, valid):
    """Upscale a storyboard page 2x and number each usable tile so the model can name one."""
    tw, th = img.width // cols, img.height // rows
    big = img.resize((img.width * 2, img.height * 2), Image.LANCZOS)
    d = ImageDraw.Draw(big)
    try:
        font = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 22)
    except OSError:
        font = ImageFont.load_default()
    for k in range(rows * cols):
        x, y = (k % cols) * tw * 2, (k // cols) * th * 2
        if not valid[k]:
            d.rectangle([x, y, x + tw * 2 - 1, y + th * 2 - 1], fill=(0, 0, 0))
            continue
        d.rectangle([x, y, x + 34, y + 26], fill=(255, 230, 0))
        d.text((x + 4, y + 1), str(k + 1), fill=(0, 0, 0), font=font)
    return big


def score_video(cand, want, need):
    """Best storyboard moment of one video: {t, score, x, reason} or None."""
    info = json.loads(ytdlp("-J", f"https://www.youtube.com/watch?v={cand['id']}"))
    heights = [f.get("height") or 0 for f in info["formats"] if f.get("vcodec") not in (None, "none") and not f["format_id"].startswith("sb")]
    if max(heights or [0]) < 1080:
        log(f"    skip {cand['id']}: under 1080p")
        return None
    cand["license"] = info.get("license") or "Standard YouTube License"
    best = None
    dur = info.get("duration") or cand["duration"]
    for img, rows, cols, times in storyboard(info):
        valid = [dur * 0.04 < t < dur * 0.96 - need for t in times]
        if not any(valid):
            continue
        grid = label_grid(img, rows, cols, valid)
        ans = ask_vision(
            f"These are numbered thumbnails from one YouTube video, titled \"{cand['title']}\". I need a {need:.1f}-second b-roll shot "
            f"for a polished, cinematic YouTube Short that shows: {want}.\n"
            "Pick the ONE numbered thumbnail that best shows exactly that. Strongly prefer clean, well-lit, cinematic footage. "
            "Reject (score 0-3) thumbnails with ANY on-screen text, titles, subtitles, channel names, logos, watermarks (even faint, semi-transparent ones), a person talking to camera, "
            "a split screen, a black/blank frame, or anything blurry. Score 9-10 only if it is exactly the shot described and looks "
            "professional. Also say where the main subject sits horizontally (x: 0 = left edge, 0.5 = centre, 1 = right edge), "
            "because the frame will be cropped to a tall 9:16 strip.",
            [jpeg(grid)], '{"best": <number>, "score": <0-10>, "x": <0-1>, "reason": "<short>"}')
        try:
            k = int(ans.get("best", 0)) - 1
            sc = float(ans.get("score", 0))
        except (TypeError, ValueError):
            continue
        if not 0 <= k < len(times) or not valid[k]:
            continue
        if not best or sc > best["score"]:
            best = {"t": times[k], "score": sc, "x": float(ans.get("x", 0.5) or 0.5), "reason": ans.get("reason", "")}
    return best


# ---------------------------------------------------------------- download, trim, verify, frames

def download(vid, t0, t1, dest):
    out = dest / f"{vid}_{int(t0 * 10)}.%(ext)s"
    for attempt in range(2):     # section downloads fail now and then (expired stream URL): one retry fixes most
        try:
            ytdlp("-f", VCODEC, "--download-sections", f"*{t0:.2f}-{t1:.2f}", "-o", str(out), "--no-part",
                  f"https://www.youtube.com/watch?v={vid}", timeout=240)
            break
        except RuntimeError:
            if attempt:
                raise
            time.sleep(2)
    got = sorted(dest.glob(f"{vid}_{int(t0 * 10)}.*"))
    if not got:
        raise RuntimeError("download produced no file")
    return got[0]


def probe_duration(f):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(f)], capture_output=True, text=True)
    return float(r.stdout.strip() or 0)


def cuts(f):
    """Times of hard cuts inside a downloaded segment (ffmpeg scene score)."""
    r = subprocess.run(["ffmpeg", "-v", "info", "-i", str(f), "-an", "-vf", "scale=320:-2,select='gt(scene,0.32)',showinfo", "-f", "null", "-"],
                       capture_output=True, text=True)
    return [float(m) for m in re.findall(r"pts_time:([\d.]+)", r.stderr)]


def longest_shot(f, need, aim):
    """(start, end) of the continuous shot that best covers `need` seconds near `aim` (seconds into the file)."""
    total = probe_duration(f)
    edges = [0.0] + [c for c in cuts(f) if 0.05 < c < total - 0.05] + [total]
    spans = [(a + (0.08 if i else 0), b - 0.08) for i, (a, b) in enumerate(zip(edges, edges[1:]))]
    fits = [s for s in spans if s[1] - s[0] >= need]
    if fits:
        a, b = min(fits, key=lambda s: abs((s[0] + s[1]) / 2 - aim))
        mid = clamp(aim, a + need / 2, b - need / 2)
        return mid - need / 2, mid + need / 2, 1.0
    a, b = max(spans, key=lambda s: s[1] - s[0])
    return a, b, (b - a) / need          # too short: caller slows it down (or rejects it)


def clamp(v, a, b):
    return max(a, min(b, v))


def frame_at(f, t, crop_x=None):
    cmd = ["ffmpeg", "-v", "error", "-ss", f"{t:.3f}", "-i", str(f), "-frames:v", "1", "-vf", "scale=960:-2", "-f", "image2pipe", "-c:v", "mjpeg", "-"]
    return subprocess.run(cmd, capture_output=True).stdout


def crop_choices(f, t):
    """Five 9:16 crops across one full-res frame, side by side and numbered, plus their centre x (0-1)."""
    from io import BytesIO
    img = Image.open(BytesIO(subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t:.3f}", "-i", str(f), "-frames:v", "1", "-vf", "scale=-2:720",
                                             "-f", "image2pipe", "-c:v", "mjpeg", "-"], capture_output=True).stdout)).convert("RGB")
    cw = img.height * 9 / 16
    half = cw / 2 / img.width
    centres = [round(c, 3) for c in np.linspace(half, 1 - half, 5)] if half < 0.5 else [0.5] * 5
    sheet = Image.new("RGB", (5 * 300 + 4 * 12, 534), (40, 40, 40))
    d = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 34)
    except OSError:
        font = ImageFont.load_default()
    for i, cx in enumerate(centres):
        x0 = int(cx * img.width - cw / 2)
        sheet.paste(img.crop((x0, 0, x0 + int(cw), img.height)).resize((300, 534)), (i * 312, 0))
        d.rectangle([i * 312, 0, i * 312 + 46, 44], fill=(255, 230, 0))
        d.text((i * 312 + 12, 4), str(i + 1), fill=(0, 0, 0), font=font)
    return sheet, centres


def letterbox(f, t):
    """'crop=w:h:x:y,' that removes black bars baked into the video (cinematic 2.39:1 uploads), or ''."""
    r = subprocess.run(["ffmpeg", "-v", "info", "-ss", f"{max(0, t - 0.5):.2f}", "-i", str(f), "-an", "-vf", "cropdetect=limit=0.1:round=2:reset=0",
                        "-frames:v", "20", "-f", "null", "-"], capture_output=True, text=True)
    found = re.findall(r"crop=(\d+):(\d+):(\d+):(\d+)", r.stderr)
    dims = re.search(r"Video:.*?, (\d{3,5})x(\d{3,5})", r.stderr)
    if not found or not dims:
        return ""
    w, h, x, y = map(int, found[-1])
    iw, ih = map(int, dims.groups())
    if h >= ih * 0.97 and w >= iw * 0.97 or h < ih * 0.5:
        return ""
    return f"crop={w}:{h}:{x}:{y},"


def write_frames(f, a, b, speed, x, outdir, frames):
    """Crop 9:16 around x, scale to 1080x1920, JPEG sequence of exactly `frames` frames at 30 fps."""
    outdir.mkdir(parents=True, exist_ok=True)
    for old in outdir.glob("*.jpg"):
        old.unlink()
    # crop width = ih*9/16; centre at x*iw, clamped inside the frame
    crop = f"crop=ih*9/16:ih:clip({x:.3f}*iw-ih*9/32\\,0\\,iw-ih*9/16):0"
    bars = letterbox(f, (a + b) / 2)
    vf = f"trim=start={a:.3f}:end={b:.3f},setpts=(PTS-STARTPTS)/{speed:.4f},fps={FPS},{bars}{crop},scale={OUT_W}:{OUT_H}:flags=lanczos,unsharp=5:5:0.4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(f), "-an", "-vf", vf, "-frames:v", str(frames), "-q:v", "2",
                    str(outdir / "%04d.jpg")], check=True)
    n = len(list(outdir.glob("*.jpg")))
    if n < frames:   # source ran a frame or two short: hold the last frame
        last = outdir / f"{n:04d}.jpg"
        for k in range(n + 1, frames + 1):
            (outdir / f"{k:04d}.jpg").write_bytes(last.read_bytes())
    return frames


# ---------------------------------------------------------------- per clip

def clip_times(spec, d):
    """Resolve each clip's start/length from the narration word timings (same cue rules as the pages, simplified)."""
    words = json.loads((d / "audio" / "words.json").read_text(encoding="utf-8"))
    keys = [re.sub(r"[^a-z0-9]", "", w["w"].lower()) for w in words]

    def cue(ref):
        m = re.match(r"^(.*?)(?:#(\d+))?([+-][\d.]+)?$", ref.strip())
        phrase, nth, off = m.group(1), int(m.group(2) or 1), float(m.group(3) or 0)
        if phrase == "start":
            return 0.0 + off
        toks = [re.sub(r"[^a-z0-9]", "", p.lower()) for p in phrase.split()]
        hits = [i for i in range(len(keys)) if keys[i:i + len(toks)] == toks]
        if len(hits) < nth:
            raise SystemExit(f"clip cue not found in narration: {ref}")
        return words[hits[nth - 1]]["s"] + off

    end = words[-1]["e"] + 0.25 + spec.get("tail", 1.6)
    clips = spec["clips"]
    starts = [cue(c["at"]) for c in clips]
    plan = [(c, s, (starts[i + 1] if i + 1 < len(clips) else end) - s) for i, (c, s) in enumerate(zip(clips, starts))]
    bad = [f"{c['id']} ({c['at']})" for c, _, n in plan if n <= 0.1]
    if bad:   # usually a cue that matched an earlier word: use "word#2"
        raise SystemExit(f"clips out of order or zero length: {', '.join(bad)}")
    return plan


def find_clip(clip, need, used, last_channel, tmp):
    if clip.get("pick"):
        p = clip["pick"]
        cands = [{"id": p["id"], "title": p.get("title", ""), "channel": p.get("channel", ""), "duration": 0, "q": "manual",
                  "best": {"t": p["t"], "score": 10, "x": clip.get("x", 0.5), "reason": "manual pick"}}]
    else:
        found = [c for c in search(clip["q"], used) if c["channel"] != last_channel]
        log(f"    {len(found)} candidates after filters")
        cands = []
        for c in found[:MAX_CANDIDATES]:
            try:
                c["best"] = score_video(c, clip["want"], need)
            except Exception as e:
                log(f"    skip {c['id']}: {e}")
                continue
            if c["best"]:
                log(f"    {c['best']['score']:>4.1f}  {c['id']}  t={c['best']['t']:.0f}s  {c['title'][:50]}  ({c['best']['reason'][:60]})")
                cands.append(c)
        cands.sort(key=lambda c: -c["best"]["score"])
    for c in cands:
        b = c["best"]
        if b["score"] < MIN_SCORE:
            break
        # thumbnails cover ~2 s each: grab a window around the tile, then keep one continuous shot
        t0 = max(0.0, b["t"] - 1.0)
        try:
            f = download(c["id"], t0, b["t"] + need + 2.5, tmp)
        except Exception as e:
            log(f"    download failed {c['id']}: {e}")
            continue
        slow = clip.get("slow", 1.0)
        a, e, fit = longest_shot(f, need * slow, b["t"] - t0 + 0.5)
        if fit < 0.6:
            log(f"    {c['id']}: longest unbroken shot only {e - a:.1f}s, need {need * slow:.1f}s")
            continue
        speed = slow * min(1.0, fit)
        x = clip.get("x", b["x"])
        if not clip.get("pick"):
            sheet, centres = crop_choices(f, (a + e) / 2)
            chk = ask_vision(f"These are 5 numbered tall crops of the same video frame. I need a cinematic vertical b-roll shot showing: "
                             f"{clip['want']}.\nWhich crop shows that best (the main subject clearly inside the crop, not cut off)? "
                             "Then score that crop 0-10 as a shot for a polished YouTube Short. Score 0-3 if it has on-screen text, logos, "
                             "watermarks, a person talking to camera, or blur, or if no crop shows the subject.",
                             [jpeg(sheet)], '{"crop": <1-5>, "score": <0-10>, "reason": "<short>"}')
            if float(chk.get("score", 0) or 0) < MIN_SCORE:
                log(f"    {c['id']}: full-res crops rejected ({chk})")
                continue
            k = int(chk.get("crop", 3) or 3) - 1
            x = clip.get("x", centres[max(0, min(4, k))])
        return c, f, a, e, speed, x
    return None


def overlay_text(outdir):
    """Watermarks / logo bugs / subtitles in the finished frames (corners included), checked on 3 frames: description or ''."""
    fs = sorted(outdir.glob("*.jpg"))
    for f in (fs[2], fs[len(fs) // 2], fs[-3]) if len(fs) > 5 else fs[:1]:
        a = ask_vision("Look carefully at this video frame, including the corners and edges. Is there any watermark, channel name, logo bug, "
                       "URL, copyright notice, subtitle, or other text overlaid on top of the footage? Ignore text that is physically part of "
                       "the scene (signs, screens, keyboard letters, departure boards).",
                       [jpeg(Image.open(f).resize((540, 960)))], '{"overlay_text": true|false, "what": "<short>"}')
        if a.get("overlay_text"):
            return a.get("what") or "overlay text"
    return ""


def contact_sheet(d, manifest):
    tiles = []
    for m in manifest["clips"]:
        fdir = d / "broll" / m["id"]
        frames = sorted(fdir.glob("*.jpg"))
        if not frames:
            continue
        im = Image.open(frames[len(frames) // 2]).resize((270, 480))
        dr = ImageDraw.Draw(im)
        dr.rectangle([0, 440, 270, 480], fill=(0, 0, 0))
        dr.text((6, 446), f"{m['id']}  {m['need']:.1f}s", fill=(255, 230, 0))
        dr.text((6, 462), f"{m['score']:.0f}/10 {m['channel'][:28]}", fill=(255, 255, 255))
        tiles.append(im)
    if not tiles:
        return
    cols = 6
    sheet = Image.new("RGB", (cols * 270, ((len(tiles) + cols - 1) // cols) * 480))
    for i, im in enumerate(tiles):
        sheet.paste(im, ((i % cols) * 270, (i // cols) * 480))
    (d / "out").mkdir(exist_ok=True)
    sheet.save(d / "out" / "broll_sheet.jpg", quality=88)


def main():
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    d = Path(sys.argv[1]).resolve()
    only = [a for a in sys.argv[2:] if not a.startswith("--")]
    force = "--force" in sys.argv
    spec = json.loads((d / "short.json").read_text(encoding="utf-8"))
    mpath = d / "broll" / "manifest.json"
    manifest = json.loads(mpath.read_text(encoding="utf-8")) if mpath.exists() else {"clips": []}
    have = {m["id"]: m for m in manifest["clips"]}
    plan = clip_times(spec, d)
    tmp = Path(tempfile.mkdtemp(prefix="broll_"))
    done, t_all = [], time.time()
    for clip, start, need in plan:
        frames = int(round((need + 0.4) * FPS))    # a little extra for transitions
        prev = have.get(clip["id"])
        if only and clip["id"] not in only:
            if prev:
                done.append(prev)
            continue
        redo =force or (only and clip["id"] in only) or not prev or prev.get("frames", 0) < frames or not (d / "broll" / clip["id"]).exists()
        if not redo:
            done.append(prev)
            continue
        if "--reframe" in sys.argv and prev:   # same source moment, new download + crop (no search)
            clip = {**clip, "x": prev["x"], "pick": {"id": prev["vid"], "t": prev["src_start"] - 0.5 + (need + 0.4) / 2,
                                                     "title": prev["title"], "channel": prev["channel"]}}
        log(f"== {clip['id']}  ({need:.1f}s)  {clip['want']}")
        used = {m["vid"] for m in done} | {m["vid"] for m in manifest["clips"] if m["id"] != clip["id"]}
        if prev and "--reframe" not in sys.argv:
            used |= {prev["vid"]} | set(prev.get("rejected", []))   # re-picking means the old source was not wanted
            clip["_rejected"] = sorted(set(prev.get("rejected", [])) | {prev["vid"]})
        last_channel = done[-1]["channel"] if done else None
        for _ in range(3):      # a pick whose finished frames show a watermark is dropped and the next source tried
            got = find_clip(clip, need + 0.4, used, last_channel, tmp)
            if not got or clip.get("pick"):
                break
            write_frames(got[1], got[2], got[3], got[4], got[5], d / "broll" / clip["id"], frames)
            mark = overlay_text(d / "broll" / clip["id"])
            if not mark:
                break
            log(f"    {got[0]['id']}: watermark in the frames ({mark}); trying the next source")
            used.add(got[0]["id"])
            got = None
        if not got:
            log(f"   !! no usable clip for {clip['id']}; keeping the old one" if prev else f"   !! no usable clip for {clip['id']}")
            if prev:
                done.append(prev)
            continue
        c, f, a, e, speed, x = got
        write_frames(f, a, e, speed, x, d / "broll" / clip["id"], frames)
        m = {"id": clip["id"], "vid": c["id"], "url": f"https://www.youtube.com/watch?v={c['id']}", "title": c["title"],
             "channel": c["channel"], "license": c.get("license", ""), "src_start": round(max(0.0, c["best"]["t"] - 1.0) + a, 2),
             "seconds": round(e - a, 2), "speed": round(speed, 3), "x": round(x, 3), "score": c["best"]["score"],
             "need": round(need, 2), "frames": frames, "query": c["q"], "rejected": clip.get("_rejected", [])}
        log(f"   -> {c['id']} @ {m['src_start']}s x={x:.2f} speed={speed:.2f}  {c['title'][:60]}")
        done.append(m)
        manifest["clips"] = done + [p for p in manifest["clips"] if p["id"] not in {q["id"] for q in done}]
        mpath.parent.mkdir(parents=True, exist_ok=True)
        mpath.write_text(json.dumps(manifest, indent=1), encoding="utf-8")
    order = [c["id"] for c, _, _ in plan]
    manifest["clips"] = sorted(done, key=lambda m: order.index(m["id"]) if m["id"] in order else 999)
    mpath.parent.mkdir(parents=True, exist_ok=True)
    mpath.write_text(json.dumps(manifest, indent=1), encoding="utf-8")
    contact_sheet(d, manifest)
    missing = [c["id"] for c, _, _ in plan if c["id"] not in {m["id"] for m in manifest["clips"]}]
    log(f"{len(manifest['clips'])}/{len(plan)} clips in {time.time() - t_all:.0f}s -> out/broll_sheet.jpg" + (f"   MISSING: {missing}" if missing else ""))
    if missing:
        sys.exit(1)


if __name__ == "__main__":
    main()
