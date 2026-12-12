"""Fully local, unattended "World right now" episode: news -> script -> voice -> scenes -> music -> render. Free.
Usage: python engine/tools/auto.py [name]            (default name: world-YYYY-MM-DD)
  env CLAUDE_MODEL (default anthropic/claude-sonnet-5.5 via OpenRouter), OPENROUTER_API_KEY (or in .env), SKIP_MUSIC=1 (reuse the newest local score), SKIP_RENDER=1
Needs: OPENROUTER_API_KEY for all text, ~/ai/tts-venv (mlx-audio), ComfyUI with YuE2 for music. Every step is checked; a failed step stops
the run with the reason in shorts/<name>/out/auto.log. Facts come only from the RSS digest (news.md)."""
import json
import os
import re
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

ENGINE = Path(__file__).resolve().parent.parent
PROJECT = ENGINE.parent
TOOLS = ENGINE / "tools"
MODEL = os.environ.get("CLAUDE_MODEL", "anthropic/claude-sonnet-5.5")
OPENROUTER = "https://openrouter.ai/api/v1/chat/completions"
PY, NODE = sys.executable, shutil.which("node") or "node"
LOG = None


def log(msg):
    line = f"[{time.strftime('%H:%M:%S')}] {msg}"
    print(line, flush=True)
    if LOG:
        with open(LOG, "a", encoding="utf-8") as f:
            f.write(line + "\n")


def api_key():
    """OPENROUTER_API_KEY from the environment, this folder's .env, or the main checkout's .env (never printed)."""
    key = os.environ.get("OPENROUTER_API_KEY")
    for env in (PROJECT / ".env", Path.home() / "one-shot-video" / ".env"):
        if not key and env.exists():
            m = re.search(r"^OPENROUTER_API_KEY=(.+)$", env.read_text(encoding="utf-8"), re.M)
            key = m.group(1).strip().strip("\"'") if m else None
    if not key:
        raise SystemExit("missing OPENROUTER_API_KEY (set it in the environment or in .env)")
    return key


def llm(system, user, schema=None, temperature=0.6):
    """One Claude call through OpenRouter. With a schema the reply must be JSON (parsed and checked by the callers);
    no silent fallback to a weaker model."""
    body = {"model": MODEL, "max_tokens": 8000, "temperature": temperature,
            "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}]}
    if schema:  # this model rejects forced tool_choice, so ask for JSON in the reply and parse it
        body["messages"][0]["content"] += "\n\nReply with ONLY a JSON object (no prose, no code fence) matching this JSON schema:\n" + json.dumps(schema)
    headers = {"Content-Type": "application/json", "Authorization": f"Bearer {api_key()}"}
    t0 = time.time()
    for attempt in range(3):
        req = urllib.request.Request(OPENROUTER, data=json.dumps(body).encode(), headers=headers)
        try:
            r = json.loads(urllib.request.urlopen(req, timeout=300).read())
            if "error" in r:
                raise urllib.error.URLError(str(r["error"])[:300])
            break
        except urllib.error.HTTPError as e:
            msg = e.read().decode()[:400]
            if e.code in (429, 500, 502, 503, 529) and attempt < 2:
                log(f"  llm: HTTP {e.code}, retrying"); time.sleep(10 * (attempt + 1)); continue
            raise SystemExit(f"OpenRouter API {e.code}: {msg}") from None
        except (urllib.error.URLError, TimeoutError) as e:
            if attempt < 2:
                log(f"  llm: {e}, retrying"); time.sleep(10 * (attempt + 1)); continue
            raise SystemExit(f"OpenRouter unreachable: {e}") from None
    u = r.get("usage", {})
    log(f"  llm: {u.get('prompt_tokens')} in / {u.get('completion_tokens')} out tokens, {time.time() - t0:.0f}s")
    msg = r["choices"][0]["message"]
    if schema:
        txt = (msg.get("content") or "").strip()
        txt = re.sub(r"^```(?:json)?\s*|\s*```$", "", txt)
        try:
            return json.loads(txt)
        except ValueError:
            raise SystemExit(f"model did not return valid JSON: {txt[:300]}") from None
    return msg.get("content") or ""


def run(*cmd, env=None, check=True):
    r = subprocess.run([str(c) for c in cmd], cwd=PROJECT, capture_output=True, text=True, env={**os.environ, **(env or {})})
    if check and r.returncode != 0:
        raise SystemExit(f"step failed: {' '.join(map(str, cmd))}\n{(r.stderr or r.stdout)[-2000:]}")
    return r


# ---------------------------------------------------------------- 1. news -> plan + script

PLAN_SCHEMA = {
    "type": "object", "required": ["stories", "script", "hook_title"],
    "properties": {
        "hook_title": {"type": "string"},
        "stories": {"type": "array", "minItems": 3, "maxItems": 4, "items": {
            "type": "object", "required": ["headline", "country", "lon", "lat", "facts", "link"],
            "properties": {"headline": {"type": "string"}, "country": {"type": "string"}, "lon": {"type": "number"},
                           "lat": {"type": "number"}, "facts": {"type": "array", "items": {"type": "string"}}, "link": {"type": "string"}}}},
        "script": {"type": "string"},
    },
}

WRITER = """You write scripts for a viral YouTube Shorts series "What's happening in the world right now".
Rules:
- Use ONLY facts and numbers stated in the news digest. Never invent numbers, names or dates.
- Pick the 3 or 4 biggest stories most people around the world would care about. Prefer stories in different countries.
- Script: 100-120 words, one paragraph (it must run under 55 seconds spoken). Start exactly with: "Here's what's happening in the world right now... in under a minute."
  Then "One." story, "Two." story, "Three." story (and "Four." if 4 stories). Explain like to a 12-year-old: short
  sentences, one idea each, concrete numbers. End with one short line that ties the stories together.
- Spell numbers as words (e.g. "two hundred thousand", "forty percent"), no digits or symbols in the script.
- For each story give the country (its common English name, e.g. "Brazil", "Yemen", "United States of America"), a
  camera longitude/latitude centred on where the story happens, the key facts you used, and the digest link."""

EXAMPLE_SCRIPT = (PROJECT / "shorts" / "world-right-now" / "script.txt")


def write_script(d, news):
    ex = EXAMPLE_SCRIPT.read_text(encoding="utf-8").strip() if EXAMPLE_SCRIPT.exists() else ""
    user = f"Example of the style (a past episode):\n{ex}\n\nToday's news digest:\n{news}\n\nWrite today's episode."
    for attempt in range(3):
        plan = llm(WRITER, user, PLAN_SCHEMA)
        s = plan["script"].strip()
        n = len(s.split())
        problems = []
        if not 95 <= n <= 125:
            problems.append(f"script is {n} words; it must be 100-120")
        if re.search(r"\d", s):
            problems.append("script contains digits; spell numbers as words")
        # the beat words key the on-screen chapters to their FIRST spoken occurrence, so they must not appear anywhere else
        for beat in ("one", "two", "three", "four"):
            outside = [m for m in re.findall(r"\b" + beat + r"\b", re.sub(r"\b" + beat.capitalize() + r"\.", "", s, count=1), re.I)]
            if outside:
                problems.append(f'the word "{beat}" appears outside its beat "{beat.capitalize()}." (e.g. in a number such as "three hundred"); reword so each beat word occurs only once')
        if "One." not in s or "Two." not in s or "Three." not in s:
            problems.append('script must contain the beats "One." "Two." "Three."')
        if not problems:
            return plan
        log(f"  script rejected ({'; '.join(problems)}), retrying")
        user += f"\n\nYour previous attempt had problems: {'; '.join(problems)}. Fix them."
    raise SystemExit("could not get a valid script after 3 attempts")


# ---------------------------------------------------------------- 3. script + words -> scenes

STORY_DOC = """Scene types (JSON). Every "at" value is a CUE: an exact phrase of 1-4 consecutive words copied from the narration
(case and punctuation ignored). A cue must appear in the narration word list.
- {"type":"wStory","at":CUE (first words of the story, right after its number),
   "place":{"lon":N,"lat":N,"dist":N (1.3 = close city/strait, 2.2 = one country, 3.3 = huge country/region)},
   "hi": index of the story's country in "highlights" (0-3),
   "color": one of orange|amber|red|green|blue|cyan,
   "kicker": 2-4 word topic label, "title": ["SHORT LINE", "SECOND LINE"] (each line max 14 characters),
   "label": {"text":"COUNTRY OR PLACE","lon":N,"lat":N,"at":CUE}  (optional, big name pinned on the map),
   "stats": [{"at":CUE (the words where the number is said),"value":"2,450,000","label":"what it counts (max 26 chars)",
              "prefix":"$" (optional),"suffix":"%" (optional),"style":"count" or "slot"}]  (0-2 numbers FROM THE FACTS),
   "stamp": {"text":"ONE OR TWO WORDS","at":CUE} (optional, a verdict the facts state; keep hedges, e.g. SUSPECTED PLAGUE, ALLEGED SPY; must not repeat the title),
   "callout": {"lon":N,"lat":N,"label":"PLACE","sub":"short note","at":CUE} (optional, pin a specific city/site)}
Rules: never put more than one stat at the same moment; values must match the facts exactly; keep titles punchy."""


def word_list(words):
    return " ".join(w["w"] for w in words)


def cue_ok(c, keys):
    toks = [re.sub(r"[^a-z0-9]", "", t.lower()) for t in str(c).split()]
    toks = [t for t in toks if t]
    if not toks:
        return False
    return any(keys[i:i + len(toks)] == toks for i in range(len(keys) - len(toks) + 1))


def story_cues(scene):
    out = [scene.get("at")]
    for k in ("label", "stamp", "callout"):
        if isinstance(scene.get(k), dict):
            out.append(scene[k].get("at"))
    out += [s.get("at") for s in scene.get("stats", []) if isinstance(s, dict)]
    return [c for c in out if c is not None]


CHECKER = """You are a strict fact checker for on-screen text in a news video. You get the facts of one story and a list of
on-screen texts. A text is SUPPORTED only if the facts say it (a fair short paraphrase is fine). Anything that adds certainty
(e.g. CONFIRMED when the facts say suspected), DROPPING a hedge the facts use (suspected, alleged, reportedly, accused, claimed)
— e.g. PLAGUE when the facts say suspected plague — a new number, a new name or a judgement not in the facts is NOT supported.
Return JSON {"unsupported": [the exact texts that are not supported]}."""


def digits(s):
    return re.sub(r"[^0-9.]", "", str(s)).strip(".")


def sanitize(sc, st):
    """Deterministic + model checks so a wrong or filler claim never reaches the screen."""
    facts = " ".join([st["headline"], *st["facts"]])
    fact_nums = {digits(x) for x in re.findall(r"\d[\d,]*(?:\.\d+)?", facts)}
    keep = []
    for s in sc.get("stats") or []:
        if isinstance(s, dict) and digits(s.get("value")) in fact_nums:
            keep.append(s)
        else:
            log(f"  dropped stat {s.get('value')!r} (number not in the facts)")
    sc["stats"] = keep[:2]
    title = " ".join(sc.get("title") if isinstance(sc.get("title"), list) else [str(sc.get("title", ""))]).lower()
    stamp_words = set(re.findall(r"[a-z0-9]+", str((sc.get("stamp") or {}).get("text", "")).lower()))
    if isinstance(sc.get("stamp"), dict) and stamp_words <= set(re.findall(r"[a-z0-9]+", title)):
        log(f"  dropped stamp {sc['stamp']['text']!r} (repeats the title)"); sc.pop("stamp")
    if isinstance(sc.get("callout"), dict):
        sc.pop("label", None)  # a pinned callout and a big country label collide
    texts = {}
    for k in ("kicker",):
        if sc.get(k): texts[str(sc[k])] = ("kicker", None)
    for ln in (sc.get("title") if isinstance(sc.get("title"), list) else [sc.get("title")]):
        if ln: texts[str(ln)] = ("title", None)
    if isinstance(sc.get("stamp"), dict): texts[str(sc["stamp"].get("text"))] = ("stamp", None)
    for i, s in enumerate(sc["stats"]): texts[f"{s.get('prefix', '')}{s['value']}{s.get('suffix', '')} {s.get('label', '')}".strip()] = ("stat", i)
    if isinstance(sc.get("callout"), dict): texts[f"{sc['callout'].get('label', '')} {sc['callout'].get('sub', '')}".strip()] = ("callout", None)
    try:
        bad = set(llm(CHECKER, "Facts:\n" + "\n".join(f"- {f}" for f in [st["headline"], *st["facts"]]) +
                      "\n\nOn-screen texts:\n" + "\n".join(f"- {t}" for t in texts), {"type": "object"}, 0.0).get("unsupported", []))
    except Exception as e:
        raise SystemExit(f"fact check failed ({e}); not shipping unchecked on-screen claims")
    for t in bad:
        kind, i = texts.get(t, (None, None))
        if kind == "stamp": sc.pop("stamp", None)
        elif kind == "callout": sc.pop("callout", None)
        elif kind == "stat": sc["stats"] = [s for j, s in enumerate(sc["stats"]) if j != i]
        elif kind == "kicker": sc["kicker"] = st["country"]
        elif kind == "title": sc["title"] = [st["country"].upper()[:14]]
        if kind: log(f"  fact check removed {kind}: {t!r}")


def build_scenes(d, plan, words):
    keys = [re.sub(r"[^a-z0-9]", "", w["w"].lower()) for w in words]
    script = word_list(words)
    nums = ["One.", "Two.", "Three.", "Four."]
    stories = plan["stories"]
    scenes = [{"type": "wHook", "at": "start", "world": "world", "right": "right now", "minute": "in under"}]
    for i, st in enumerate(stories):
        num = nums[i]
        nxt = words[[k for k, w in enumerate(words) if w["w"] == num][0] + 1]["w"] if num in [w["w"] for w in words] else None
        facts = "\n".join(f"- {f}" for f in st["facts"])
        user = (f"{STORY_DOC}\n\nNarration (all words in order):\n{script}\n\nStory {i + 1}: {st['headline']}\nCountry: {st['country']} "
                f"(highlight index {i}), camera lon {st['lon']}, lat {st['lat']}\nFacts:\n{facts}\n\n"
                f"The story starts right after the word \"{num}\" (next word: \"{nxt}\"). Write the ONE wStory scene for this story as JSON. "
                f"All cues must come from this story's part of the narration.")
        for attempt in range(3):
            sc = llm("You are a motion designer writing scene data for a news Short. Output only JSON.", user, {"type": "object"}, 0.4)
            sc["type"], sc["hi"] = "wStory", i
            bad = [c for c in story_cues(sc) if not cue_ok(c, keys)]
            if not bad:
                break
            log(f"  story {i + 1} cues not in narration: {bad}; retrying")
            user += f"\n\nThese cues are not phrases from the narration: {bad}. Copy exact words from the narration."
        else:  # drop the bad optional parts rather than fail the episode
            for k in ("label", "stamp", "callout"):
                if isinstance(sc.get(k), dict) and not cue_ok(sc[k].get("at"), keys):
                    sc.pop(k)
            sc["stats"] = [s for s in sc.get("stats", []) if cue_ok(s.get("at"), keys)]
            if not cue_ok(sc.get("at"), keys):
                sc["at"] = f"{num}+0.4"
        sc.setdefault("place", {"lon": st["lon"], "lat": st["lat"], "dist": 2.2})
        sanitize(sc, st)
        if num in [w["w"] for w in words]:
            scenes.append({"type": "wChapter", "at": num, "num": f"0{i + 1}", "title": st["country"].upper()[:14]})
        scenes.append(sc)
    # closing line: the last sentence of the script
    last = re.split(r"(?<=[.!?])\s+", plan["script"].strip())[-1]
    start = " ".join(last.split()[:3])  # the ending starts with the last sentence
    if len(last.split()) > 8 and "," in last:  # long closing sentence: show only the punchline after the last comma
        last = last.rsplit(",", 1)[1].strip()
    lw = last.split()
    scenes.append({"type": "wEnd", "at": start, "line": [" ".join(lw[: len(lw) // 2]), " ".join(lw[len(lw) // 2:])][:2]})
    return scenes


def write_upload(d, plan):
    facts = "\n".join(f"- {s['headline']}: " + "; ".join(s["facts"]) + f" ({s['link']})" for s in plan["stories"])
    (d / "upload.txt").write_text(f"Title: What's Happening in the World Right Now 🌍 ({time.strftime('%d %b %Y')})\n"
                                  f"Description:\n{plan.get('hook_title', '')}\n#shorts #news #worldnews #explained\n\n"
                                  f"Facts (from the RSS digest, news.md):\n{facts}\n", encoding="utf-8")


# ---------------------------------------------------------------- main

def main():
    global LOG
    name = sys.argv[1] if len(sys.argv) > 1 else time.strftime("world-%Y-%m-%d")
    d = PROJECT / "shorts" / name
    (d / "out").mkdir(parents=True, exist_ok=True)
    LOG = d / "out" / "auto.log"
    t_all = time.time()
    log(f"episode {name} with {MODEL}")

    log("1/7 news digest")
    if not (d / "news.md").exists():
        run(PY, TOOLS / "news.py", d, 14)
    news = (d / "news.md").read_text(encoding="utf-8")

    log("2/7 plan + script (Claude)")
    if not (d / "plan.json").exists():
        plan = write_script(d, news)
        (d / "plan.json").write_text(json.dumps(plan, indent=1), encoding="utf-8")
    plan = json.loads((d / "plan.json").read_text(encoding="utf-8"))
    (d / "script.txt").write_text(plan["script"].strip() + "\n", encoding="utf-8")
    log(f"  stories: {' | '.join(s['headline'][:60] for s in plan['stories'])}")

    base = json.loads((PROJECT / "shorts" / "world-right-now" / "short.json").read_text(encoding="utf-8"))
    spec = {"style": "mograph", "title": "What's Happening in the World Right Now", "tts": "local", "voice": os.environ.get("VOICE", "Ryan"),
            "tempo": 1.06, "tail": 2.4, "direction": base["direction"], "highlights": [[s["country"]] for s in plan["stories"]][:4],
            "music": {**base["music"], "engine": "local", "seconds": 60, "db": -21}, "keywords": [], "scenes": []}
    spec["motionBlur"] = {"samples": 4, "shutter": 0.5}
    geo = {g["properties"]["name"] for g in json.loads((ENGINE / "web" / "assets" / "geo" / "countries-50m.json").read_text())["objects"]["countries"]["geometries"]}
    low = {n.lower(): n for n in geo} | {"usa": "United States of America", "us": "United States of America", "united states": "United States of America",
                                        "uk": "United Kingdom", "britain": "United Kingdom", "drc": "Dem. Rep. Congo"}
    spec["highlights"] = [[low.get(h[0].lower(), h[0])] for h in spec["highlights"]]
    missing = [h[0] for h in spec["highlights"] if h[0] not in geo]
    if missing:
        log(f"  no map outline for {missing} (no glow for those)")
    (d / "short.json").write_text(json.dumps(spec, indent=1), encoding="utf-8")

    log("3/7 voice + alignment (local Qwen3-TTS, stable-ts)")
    if not (d / "audio" / "words.json").exists():
        run(PY, TOOLS / "make.py", d, "voice", "vo", "align", "--force", env={"LOCAL": "1"})
    words = json.loads((d / "audio" / "words.json").read_text(encoding="utf-8"))

    log("4/7 scenes (Claude, cue-checked)")
    spec["scenes"] = build_scenes(d, plan, words)
    spec["music"]["drop"] = "One."
    stop = {"of", "the", "and", "in", "on", "a", "an", "to", "for"}  # words from names like "Republic of the Congo" must not glow
    spec["keywords"] = sorted({w for s in plan["stories"] for w in s["country"].split() if w.lower() not in stop} | {"One", "Two", "Three", "Four"})
    (d / "short.json").write_text(json.dumps(spec, indent=1), encoding="utf-8")
    r = run(NODE, TOOLS / "events.js", d, check=False)
    if r.returncode != 0:
        raise SystemExit(f"scene validation failed:\n{(r.stderr or r.stdout)[-1500:]}")

    log("5/7 music (local YuE2)")
    music = d / "audio" / "music" / "score.mp3"
    if not music.exists():
        prev = sorted(PROJECT.glob("shorts/*/audio/music/score.mp3"), key=lambda p: p.stat().st_mtime)
        if os.environ.get("SKIP_MUSIC") == "1" and prev:
            music.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(prev[-1], music)
            log(f"  reused {prev[-1].relative_to(PROJECT)}")
        else:
            run(PY, TOOLS / "music.py", d, "score", env={"LOCAL": "1"})

    log("6/7 events, mix, check, stills")
    run(PY, TOOLS / "make.py", d, "events", "mix", "check", "snaps")
    log("  " + (d / "out" / "check.txt").read_text(encoding="utf-8").strip().replace("\n", "\n  ") if (d / "out" / "check.txt").exists() else "")

    if os.environ.get("SKIP_RENDER") != "1":
        log("7/7 render")
        run(PY, TOOLS / "make.py", d, "render")
    write_upload(d, plan)
    log(f"done in {(time.time() - t_all) / 60:.1f} min -> {d / 'out' / (name + '.mp4')}")


if __name__ == "__main__":
    main()
