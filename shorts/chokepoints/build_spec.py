"""Builds short.json's visual timeline for the chokepoints documentary (map style). Run: python build_spec.py
Cues are narration phrases (see audio/words.json); coordinates are [lon, lat]."""
import json
from pathlib import Path

HERE = Path(__file__).parent
spec = json.loads((HERE / "short.json").read_text(encoding="utf-8"))

# ---------- geography ----------
AE = [[121.8, 30.8], [122.5, 26], [117, 20], [112, 12], [106, 5], [104.3, 1.3], [103.4, 1.2], [101.3, 2.6], [98.5, 5.5], [94, 6.2],
      [86, 5.8], [80.5, 5.5], [73, 8], [62, 12.5], [52, 13], [45.5, 12.3], [43.4, 12.6], [41.5, 15], [38.5, 20], [35, 25.5],
      [33.5, 28.3], [32.56, 29.9], [32.35, 30.6], [32.31, 31.3], [30, 32.8], [22, 34.5], [12, 37.3], [4, 37.5], [-5.6, 35.95],
      [-9.8, 37.5], [-10, 43.5], [-5.5, 48.3], [1.5, 51], [4, 51.95]]
CAPE = [[80.5, 5.5], [70, -5], [55, -20], [40, -32], [20, -36.5], [10, -30], [3, -10], [-12, 5], [-19, 15], [-17, 28], [-11, 38],
        [-10, 43.5], [-5.5, 48.3], [1.5, 51], [4, 51.95]]
GULF_ASIA = [[50.2, 26.8], [52, 26.5], [54.5, 26.2], [55.8, 26.4], [56.45, 26.6], [56.9, 26.1], [57.8, 25.3], [60, 23], [66, 17],
             [73, 10], [80.5, 5.5], [86, 5.8], [94, 6.2], [98.5, 5.5], [101.3, 2.6], [103.4, 1.2], [104.3, 1.3], [107, 4], [112, 12],
             [117, 20], [121.8, 30.8]]
PACIFIC = [[-74, 40.3], [-73, 30], [-75, 20], [-79.9, 9.6], [-79.5, 8.6], [-90, 12], [-110, 20], [-140, 28], [-170, 33]]
# Gulf export lanes, each passing Hormuz at waypoint index `pt`
GULF = {
    "kuwait": ([[48.3, 29.2], [49.2, 28.3], [50.3, 27.4], [51.5, 27.0], [53.5, 26.6], [55.5, 26.45], [56.35, 26.6], [56.85, 26.2], [57.8, 25.2], [59.5, 23.8]], 6),
    "basra": ([[48.9, 29.6], [49.6, 28.9], [50.7, 27.9], [52.3, 27.1], [54.3, 26.6], [55.7, 26.5], [56.4, 26.62], [56.9, 26.25], [57.9, 25.3], [59.7, 23.9]], 6),
    "rastanura": ([[50.3, 26.75], [51.4, 26.8], [53.3, 26.5], [55.2, 26.35], [56.3, 26.55], [56.8, 26.15], [57.7, 25.2], [59.4, 23.7]], 4),
    "qatar": ([[51.65, 25.95], [52.8, 26.1], [54.5, 26.2], [55.7, 26.35], [56.33, 26.52], [56.8, 26.1], [57.8, 25.15], [59.5, 23.6]], 4),
    "uae": ([[55.0, 25.1], [55.5, 25.8], [56.2, 26.42], [56.7, 26.18], [57.7, 25.1], [59.3, 23.5]], 2),
}
MAL1 = [[95.5, 6.3], [97.5, 5.6], [99.5, 3.9], [100.8, 2.8], [102.2, 2.0], [103.3, 1.25], [103.75, 1.2], [104.2, 1.27], [104.6, 1.55], [106, 3]]
MAL2 = [[106.1, 2.8], [104.7, 1.4], [104.2, 1.18], [103.75, 1.14], [103.3, 1.15], [102.1, 1.85], [100.7, 2.65], [99.4, 3.75], [97.4, 5.45], [95.4, 6.1]]
SUEZ = [[32.33, 31.9], [32.31, 31.27], [32.32, 30.95], [32.29, 30.70], [32.27, 30.58], [32.34, 30.43], [32.40, 30.33], [32.48, 30.25],
        [32.57, 30.08], [32.57, 29.93], [32.62, 29.7], [32.75, 29.3]]
SUEZ_SOUTH = [[33.25, 28.3], [32.95, 29.1], [32.7, 29.62], [32.6, 29.9]]
PANAMA = [[-79.95, 9.75], [-79.92, 9.4], [-79.915, 9.27], [-79.87, 9.2], [-79.8, 9.15], [-79.72, 9.12], [-79.66, 9.08], [-79.62, 9.03],
          [-79.59, 9.0], [-79.56, 8.93], [-79.53, 8.85], [-79.5, 8.6]]
PANAMA_QUEUE = [[-79.55, 10.7], [-79.8, 10.2], [-79.93, 9.62]]
EAST_WEST = [[49.7, 25.95], [47, 25.3], [44, 24.8], [41, 24.5], [38.06, 24.09]]
MYANMAR = [[93.55, 19.43], [95, 21.5], [97.5, 22.9], [100.2, 24.4], [102.7, 25.04]]
ADCOP = [[54.25, 23.85], [55.2, 24.4], [56.34, 25.12]]
NSR = [[4, 52], [5, 60], [15, 69.8], [33, 70.5], [50, 72.3], [70, 74.2], [90, 77.3], [110, 77], [130, 73.8], [150, 72], [170, 70],
       [190, 65.7], [182, 60], [165, 52], [150, 43], [141, 38]]
ROUND_SA = [[-74, 40.3], [-65, 20], [-38, -6], [-48, -30], [-64, -52], [-67, -56.5], [-75, -52], [-76, -35], [-80, -15], [-92, 5], [-110, 20], [-118, 33.5]]
VIA_PANAMA = [[-74, 40.3], [-75, 25], [-79.9, 9.6], [-79.5, 8.6], [-92, 13], [-110, 20], [-118, 33.5]]

HORMUZ, BAB, SUEZ_PT, MALACCA, PANAMA_PT = [56.4, 26.5], [43.4, 12.6], [32.45, 30.4], [100.5, 3.2], [-79.7, 9.1]
BOSPORUS, GIBRALTAR, DOVER, TAIWAN = [29.05, 41.1], [-5.6, 35.95], [1.4, 51.0], [119.6, 24.2]

camera, lanes, routes, markers, regions, places, measures, vessels, bars, counters, cards, titles, dates = ([] for _ in range(13))


def cam(at, lon, lat, span, dur=1.8):
    camera.append({"at": at, "lon": lon, "lat": lat, "span": span, "dur": dur})


def marker(at, lonlat, label="", sub=None, color="gold", until=None, side="right", below=False):
    m = {"at": at, "lon": lonlat[0], "lat": lonlat[1], "label": label, "color": color, "side": side, "below": below}
    if sub: m["sub"] = sub
    if until: m["until"] = until
    markers.append(m)


def place(at, lonlat, text, until=None, kind=None, size=None):
    p = {"at": at, "lon": lonlat[0], "lat": lonlat[1], "text": text}
    if until: p["until"] = until
    if kind: p["kind"] = kind
    if size: p["size"] = size
    places.append(p)


def card(at, until, kicker, title, text=None, y=None):
    c = {"at": at, "until": until, "kicker": kicker, "title": title}
    if text: c["text"] = text
    if y: c["y"] = y
    cards.append(c)


def counter(at, until, items, y=None):
    c = {"at": at, "until": until, "items": items}
    if y: c["y"] = y
    counters.append(c)


def title(at, until, kicker, text, sub=None):
    t = {"at": at, "until": until, "kicker": kicker, "text": text}
    if sub: t["sub"] = sub
    titles.append(t)


def lane(pts, at, until=None, **kw):
    l = {"pts": pts, "at": at, **kw}
    if until: l["until"] = until
    lanes.append(l)


# ================= COLD OPEN: the Ever Given (0 - 44s) =================
cam("start", 32.52, 30.12, 2.6)
dates.append({"at": "start", "text": "23 MARCH 2021"})
lane(SUEZ, "start", "every single day", canal=9, ships=16, period=26, color="white", size=1.1, seed=5,
     block={"at": "wedged", "pt": 8, "gap": 0.028, "until": "pull it free"})
lane(SUEZ_SOUTH, "start", "every single day", ships=8, period=10, color="white", size=1.1, line=False, seed=9,
     block={"at": "wedged", "pt": 3, "gap": 0.07, "until": "pull it free+0.6"})
vessels.append({"at": "start", "until": "every single day", "lon": 32.572, "lat": 30.03, "rot": -88, "size": 110,
                "turn": {"at": "pushed sideways", "rot": -18, "dur": 2.2}})
marker("Ever Given", [32.575, 30.03], "EVER GIVEN", "400 metres long", until="For six days", side="left")
place("start+0.5", [31.95, 29.72], "EGYPT", "One ship", kind="land")
place("start+0.5", [32.7, 29.5], "GULF OF SUEZ", "For six days", size=28)
cam("For six days", 32.45, 30.55, 4.6, 2.2)
counter("For six days", "One ship", [
    {"at": "six days", "value": 6, "label": "DAYS BLOCKED", "count": 0.6},
    {"at": "four hundred ships", "value": 400, "suffix": "+", "label": "SHIPS WAITING", "count": 1.2},
    {"at": "four hundred million", "value": 400, "prefix": "$", "suffix": "M", "label": "OF GOODS PER HOUR", "count": 1.4}], y=200)
card("dredgers", "One ship", "29 MARCH 2021", "Freed after six days", "dredgers, 14 tugs and a spring tide", y=760)
cam("One ship", 32.572, 30.03, 1.0, 1.4)
cam("And a traffic jam", 45, 22, 190, 3.2)
lane(AE, "traffic jam", "Five years later+3", ships=46, period=90, seed=11,
     block={"at": "traffic jam+0.2", "pt": 22, "gap": 0.006})
dates.append({"at": "Five years later", "text": "2026"})
cam("Five years later", 40, 25, 230, 2.5)
for i, (pt, name) in enumerate([(HORMUZ, "HORMUZ"), (BAB, "BAB EL-MANDEB"), (SUEZ_PT, "SUEZ"), (MALACCA, "MALACCA"), (PANAMA_PT, "PANAMA"),
                                 (BOSPORUS, "BOSPORUS"), (GIBRALTAR, "GIBRALTAR"), (DOVER, "DOVER"), (TAIWAN, "TAIWAN STRAIT")]):
    marker(f"handful of narrow gaps+{i * 0.28:.2f}", pt, "", color="gold", until="More than eighty")
dates.append({"at": "every single day+1", "text": ""})
title("every single day+1.1", "More than eighty+0.6", "A DOCUMENTARY", "The Narrow Gaps That Run the World",
      "Chokepoints, and the year they were tested")

# ================= WHAT IS A CHOKEPOINT (45 - 82s) =================
cam("More than eighty", 30, 22, 260, 2.0)
lane(AE, "More than eighty", "starting with the most dangerous", ships=46, period=80, seed=21)
lane(GULF_ASIA, "More than eighty", "starting with the most dangerous", ships=34, period=70, seed=22)
lane(PACIFIC, "More than eighty", "starting with the most dangerous", ships=18, period=60, seed=23)
counter("eighty percent", "Continents get in the way", [{"at": "eighty percent", "value": 80, "suffix": "%+", "label": "OF WORLD TRADE (BY VOLUME) GOES BY SEA", "count": 1.2}])
card("Your phone", "Continents get in the way", "EVERYDAY THINGS", "Weeks at sea", "phones, coffee, fuel...", y=700)
cam("Continents get in the way", 55, 15, 95, 2.4)
cam("So ships funnel", 60, 12, 70, 2.2)
card("These are chokepoints", "There are about a dozen", "DEFINITION", "Chokepoint", "a narrow passage most traffic must squeeze through", y=720)
cam("There are about a dozen", 30, 25, 250, 2.2)
for i, pt in enumerate([HORMUZ, BAB, SUEZ_PT, MALACCA, PANAMA_PT, BOSPORUS, GIBRALTAR, DOVER, TAIWAN, [12.5, 55.7], [-81, 24], [105.9, -6.0]]):
    marker(f"about a dozen+{i * 0.15:.2f}", pt, "", color="gold", until="But four of them")
for i, (pt, name, side) in enumerate([(HORMUZ, "HORMUZ", "right"), (BAB, "BAB EL-MANDEB / SUEZ", "left"), (MALACCA, "MALACCA", "right"),
                                      (PANAMA_PT, "PANAMA", "right")]):
    marker(f"four of them+{0.3 + i * 0.35:.2f}", pt, name, color="red", until="most dangerous one+0.8", side=side)
cam("starting with the most dangerous", 56.4, 26.4, 40, 2.0)

# ================= 1. HORMUZ (82 - 235s) =================
title("most dangerous one+1.3", "The Strait of Hormuz+1.4", "CHOKEPOINT 1 OF 4", "The Strait of Hormuz", "Iran and Oman")
cam("The Strait of Hormuz", 56.35, 26.35, 5.5, 2.4)
place("The Strait of Hormuz+0.5", [55.7, 27.35], "IRAN", "Behind it sits", kind="land")
place("The Strait of Hormuz+0.5", [56.9, 25.6], "OMAN", "Behind it sits", kind="land")
place("The Strait of Hormuz+1", [58.3, 25.4], "GULF OF OMAN", "Behind it sits")
place("The Strait of Hormuz+1", [54.6, 26.1], "PERSIAN GULF", "Behind it sits")
measures.append({"at": "thirty-three", "until": "The actual shipping lanes", "a": [56.3, 26.52], "b": [56.36, 26.82], "text": "33 KM", "side": -1})
hin = [[58.2, 24.8], [57.2, 25.8], [56.7, 26.36], [56.3, 26.64], [55.6, 26.48], [54.5, 26.32], [52.5, 26.8]]
hout = [[52.5, 26.6], [54.5, 26.12], [55.6, 26.26], [56.3, 26.47], [56.55, 26.27], [56.95, 25.97], [57.9, 24.9]]
lane(hin, "The actual shipping lanes", "Behind it sits", ships=12, period=30, color="white", seed=31)
lane(hout, "The actual shipping lanes", "Behind it sits", ships=12, period=30, color="gold", seed=32)
card("two channels", "Behind it sits", "SHIPPING LANES", "2 × 3 km", "one in, one out", y=700)
cam("Behind it sits", 51.5, 27.3, 17, 2.4)
for i, (c, cue) in enumerate([("Saudi Arabia", "Saudi Arabia"), ("Iraq", "Iraq"), ("Kuwait", "Kuwait"), ("Qatar", "Qatar"),
                              ("United Arab Emirates", "United Arab Emirates")]):
    regions.append({"at": cue, "until": "In the first half", "countries": [c], "color": "gold"})
for name, (pts, pt) in GULF.items():
    lane(pts, "exactly one way out-0.5", "For decades", ships=14, period=26, seed=len(name) * 7)
cam("In the first half", 56.8, 25.9, 14, 2.0)
counter("twenty point nine", "That's roughly a fifth", [{"at": "twenty point nine", "value": 20.9, "decimals": 1, "suffix": "M",
                                                          "label": "BARRELS OF OIL A DAY (H1 2025)", "count": 1.4}])
cam("That's roughly a fifth", 59.4, 25.8, 14, 1.8)
bars.append({"at": "That's roughly a fifth", "until": "Nearly nine in ten", "kicker": "THROUGH ONE STRAIT", "title": "Hormuz's share of oil", "max": 100,
             "rows": [{"at": "a fifth", "label": "OF ALL OIL THE WORLD USES", "value": 20, "text": "~20%"},
                      {"at": "a quarter", "label": "OF ALL OIL MOVED BY SEA", "value": 25, "text": "~25%"}]})
cam("Nearly nine in ten", 88, 18, 75, 2.6)
lane(GULF_ASIA, "In the first half", "For decades", ships=40, period=45, seed=41)
regions.append({"at": "heading to Asia", "until": "For decades", "countries": ["China", "India", "Japan", "South Korea"], "color": "gold"})
card("Nearly nine in ten", "For decades", "WHERE IT GOES", "89% to Asia", "China, India, Japan, South Korea", y=720)
cam("For decades", 52, 27.5, 14, 2.4)
dates.append({"at": "nineteen-eighties", "text": "1980s"})
regions.append({"at": "Iran-Iraq war", "until": "But even then", "countries": ["Iran", "Iraq"], "color": "red"})
for i, pt in enumerate([[50.6, 27.9], [51.9, 27.0], [53.1, 26.8], [50.1, 28.6], [52.6, 27.5], [54.4, 26.6], [49.6, 29.0], [55.3, 26.5]]):
    marker(f"both sides attacked tankers+{i * 0.35:.2f}", pt, "", color="red", until="Then, on the twenty-eighth")
card("the US Navy ended up", "But even then", "1987 - 1988", "Operation Earnest Will", "US Navy escorts reflagged Kuwaiti tankers", y=720)
lane(GULF["kuwait"][0], "the US Navy ended up", "Then, on the twenty-eighth", ships=6, period=16, color="white", seed=51)
dates.append({"at": "twenty-eighth of February", "text": "28 FEB 2026"})
cam("the nightmare came true", 55.6, 26.6, 9, 2.0)
regions.append({"at": "the nightmare came true", "until": "By June", "countries": ["Iran"], "color": "red"})
for name, (pts, pt) in GULF.items():
    lane(pts, "Then, on the twenty-eighth", "A deal in June", ships=16, period=24, seed=len(name) * 11,
         block={"at": "no ship would be allowed", "pt": pt, "gap": 0.022})
marker("Drones hit tankers", [55.9, 26.1], "TANKERS HIT", color="red", until="By June", side="left", below=True)
marker("Mines went into the water", [56.55, 26.72], "MINES", color="red", until="By June")
card("Insurers pulled out", "Traffic that normally", "WAR RISK", "Insurers pull out", None, y=760)
cam("Traffic that normally", 58.8, 26.3, 9, 1.8)
bars.append({"at": "Traffic that normally", "until": "By June", "kicker": "DAILY TRANSITS", "title": "Ships through Hormuz", "max": 110,
             "rows": [{"at": "around a hundred", "label": "BEFORE THE WAR", "value": 100, "text": "~100 a day"},
                      {"at": "collapsed to a trickle", "label": "DURING THE CLOSURE", "value": 10, "text": "~10 a day", "color": "red"}]})
dates.append({"at": "By June", "text": "JUNE 2026"})
cam("By June", 52.5, 27.0, 13, 2.2)
counter("By June", "The International Energy Agency", [
    {"at": "thousand ships", "value": 1000, "label": "SHIPS STUCK", "count": 1.0},
    {"at": "twenty thousand sailors", "value": 20000, "label": "SAILORS", "count": 1.0}])
card("The International Energy Agency", "Oil jumped", "INTERNATIONAL ENERGY AGENCY", "“The largest supply disruption”",
     "in the history of the global oil market", y=720)
dates.append({"at": "Oil jumped", "text": "MARCH 2026"})
counter("Oil jumped", "The Philippines", [{"at": "one hundred and eighteen", "value": 118, "from": 70, "prefix": "$",
                                            "label": "BRENT CRUDE, PER BARREL", "count": 1.6}])
cam("The Philippines", 70, 24, 150, 2.6)
marker("The Philippines", [121.8, 13.0], "PHILIPPINES", "national energy emergency", color="red", until="There are escape routes", side="left")
marker("Slovenia", [14.8, 46.1], "SLOVENIA", "fuel rationing", color="red", until="There are escape routes")
marker("In Bangladesh", [90.3, 23.7], "BANGLADESH", "shops close early", color="red", until="There are escape routes")
marker("And Qatar", [51.2, 25.3], "QATAR", "LNG force majeure", color="red", until="There are escape routes", below=True, side="left")
cam("There are escape routes", 45.5, 25.5, 22, 2.4)
routes.append({"id": "eastwest", "pts": [EAST_WEST[0] + ["pipeline carries oil"]] + EAST_WEST[1:-1] + [EAST_WEST[-1] + ["Red Sea#1"]], "until": "Now travel east"})
marker("to the Red Sea", [38.06, 24.09], "YANBU", "Red Sea export port", until="And here's the catch+2", below=True)
place("There are escape routes", [45, 23.2], "SAUDI ARABIA", "A deal in June", kind="land")
counter("seven million", "A deal in June", [{"at": "seven million", "value": 7, "suffix": "M", "label": "BARRELS A DAY, MAXIMUM", "count": 1.0}])
bars.append({"at": "only about a third", "until": "A deal in June", "kicker": "THE BYPASS", "title": "Not nearly enough", "max": 21, "y": 560,
             "rows": [{"label": "NORMAL FLOW THROUGH HORMUZ", "value": 20.9, "text": "20.9M b/d"},
                      {"label": "EAST-WEST PIPELINE, FULL", "value": 7, "text": "7M b/d", "color": "white"}]})
dates.append({"at": "A deal in June", "text": "JUNE 2026"})
cam("A deal in June", 55.2, 26.5, 10, 2.2)
for name, (pts, pt) in GULF.items():
    lane(pts, "A deal in June", "And here's the catch", ships=16, period=24, seed=len(name) * 13,
         block={"at": "It collapsed within weeks", "pt": pt, "gap": 0.022})
dates.append({"at": "As of late September", "text": "SEPT 2026"})
cam("As of late September", 56.35, 26.45, 6.5, 2.0)
marker("still largely shut", HORMUZ, "LARGELY SHUT", "as of late September 2026", color="red", until="largely shut+1.4")

# ================= 2. THE RED SEA (235 - 358s) =================
title("largely shut+1.6", "And here's the catch+1.2", "CHOKEPOINT 2 OF 4", "The Red Sea", "Bab el-Mandeb and the Suez Canal")
dates.append({"at": "largely shut+1.6", "text": ""})
cam("largely shut+1.6", 37.5, 23.5, 34, 3.0)
place("And here's the catch+0.5", [38.6, 20.8], "RED SEA", "Together, Suez")
marker("Suez Canal in the north", SUEZ_PT, "SUEZ CANAL", color="gold", until="Together, Suez", side="left")
cam("But to get in from the Indian Ocean", 43.3, 12.6, 4.2, 2.4)
place("a strait called", [44.3, 13.4], "YEMEN", "Together, Suez", kind="land")
place("a strait called", [42.75, 11.95], "DJIBOUTI", "Together, Suez", kind="land")
place("a strait called", [42.3, 13.35], "ERITREA", "Together, Suez", kind="land")
measures.append({"at": "twenty-nine kilometres", "until": "Its name means", "a": [43.47, 12.7], "b": [43.3, 12.47], "text": "29 KM"})
marker("Its name means", [43.42, 12.62], "BAB EL-MANDEB", "‘the Gate of Grief’", until="Together, Suez", side="right")
lane([[45.5, 12.25], [43.9, 12.45], [43.4, 12.58], [42.9, 13.2], [41.8, 14.5]], "Bab el-Mandeb", "Together, Suez", ships=10, period=16, color="white", seed=61)
cam("Together, Suez", 45, 27, 130, 2.8)
routes.append({"id": "asiaeurope", "pts": [AE[0] + ["fastest route"]] + AE[1:-1] + [AE[-1] + ["Asia and Europe+1.6"]], "until": "And this isn't the first time"})
counter("roughly twelve percent", "And this isn't the first time", [{"at": "twelve percent", "value": 12, "suffix": "%", "label": "OF GLOBAL TRADE VIA SUEZ", "count": 1.0}])
dates.append({"at": "June nineteen sixty-seven", "text": "JUNE 1967"})
cam("And this isn't the first time", 32.41, 30.34, 0.9, 2.8)
place("And this isn't the first time+1.5", [32.36, 30.46], "GREAT BITTER LAKE", "Then, in November", size=26)
lane(SUEZ, "And this isn't the first time", "Then, in November", canal=9, ships=0, line=False)
YF = [[round(32.335 + 0.13 * (i / 14) + (0.012 if i % 2 else -0.012) * 0.7, 4), round(30.405 - 0.115 * (i / 14) + (0.012 if i % 2 else -0.012), 4)]
      for i in range(15)]
for i, (lo, la) in enumerate(YF):
    vessels.append({"at": f"fifteen cargo ships+{i * 0.08:.2f}", "until": "desert sand", "lon": lo, "lat": la, "rot": -30 + (i * 37) % 60, "size": 40})
    vessels.append({"at": "desert sand", "until": "Then, in November", "lon": lo, "lat": la, "rot": -30 + (i * 37) % 60, "size": 40, "color": "sand"})
counter("fifteen cargo ships", "Their crews", [{"at": "fifteen", "value": 15, "label": "SHIPS TRAPPED", "count": 0.6},
                                               {"at": "eight years", "value": 8, "label": "YEARS", "count": 0.6}])
card("People called them", "Then, in November", "1967 - 1975", "The Yellow Fleet", "football, swaps, even an Olympic Games", y=720)
dates.append({"at": "Then, in November", "text": "NOV 2023"})
cam("Then, in November", 41.5, 15.5, 16, 2.4)
regions.append({"at": "Houthi rebels", "until": "they went around Africa", "countries": ["Yemen"], "color": "red"})
marker("They hijacked", [41.6, 15.4], "CAR CARRIER HIJACKED", "Nov 2023", color="red", until="they went around Africa", side="left")
marker("They sank", [43.1, 13.6], "CARGO SHIPS SUNK", color="red", until="they went around Africa")
cam("they went around Africa", 42, 0, 160, 3.0)
lane(AE, "Then, in November", "they went around Africa+1", ships=40, period=70, seed=71, thin={"at": "they went around Africa-1", "keep": 0.08})
lane(GULF_ASIA[10:][::-1][:1] + CAPE, "they went around Africa", "Egypt lost", ships=40, period=80, seed=72)
routes.append({"id": "cape", "pts": [CAPE[0] + ["they went around Africa"]] + CAPE[1:-1] + [CAPE[-1] + ["two weeks"]], "until": "Egypt lost"})
marker("Cape of Good Hope", [18.47, -34.36], "CAPE OF GOOD HOPE", color="gold", until="Egypt lost")
counter("The detour", "More fuel", [
    {"at": "three thousand six hundred", "value": 3600, "prefix": "+", "label": "NAUTICAL MILES", "count": 1.2},
    {"at": "two weeks", "value": 14, "prefix": "+", "label": "DAYS, ASIA TO EUROPE", "count": 0.8}])
card("More fuel", "Egypt lost", "THE COST", "More fuel. More crew.", "more ships for the same cargo", y=720)
dates.append({"at": "Egypt lost", "text": "2024"})
cam("Egypt lost", 31.5, 28.5, 16, 2.4)
regions.append({"at": "Egypt lost", "until": "The attacks paused", "countries": ["Egypt"], "color": "gold"})
counter("Egypt lost", "In October twenty twenty-three", [{"at": "seven billion", "value": 7, "prefix": "$", "suffix": "BN", "label": "CANAL FEES LOST IN 2024", "count": 1.0}])
bars.append({"at": "In October twenty twenty-three", "until": "The attacks paused", "kicker": "CONTAINER SHIPS / MONTH", "title": "Through the Suez Canal",
             "rows": [{"at": "five hundred and eighty-three", "label": "OCTOBER 2023", "value": 583},
                      {"at": "one hundred and twenty", "label": "NOVEMBER 2025", "value": 120, "color": "red"}]})
dates.append({"at": "Then this July", "text": "JULY 2026"})
cam("Then this July", 43.2, 13.0, 7, 2.2)
regions.append({"at": "new blockade", "until": "Now travel east", "countries": ["Yemen"], "color": "red"})
dates.append({"at": "In August", "text": "AUGUST 2026"})
marker("In August", [43.25, 12.95], "AT LEAST 6 KILLED", "August 2026", color="red", until="living up to its name+1.2", side="left")

# ================= 3. MALACCA (358 - 419s) =================
title("living up to its name+1.5", "Now travel east+1.0", "CHOKEPOINT 3 OF 4", "The Strait of Malacca", "Malaysia and Sumatra")
dates.append({"at": "living up to its name+1.5", "text": ""})
cam("living up to its name+1.5", 100.8, 3.4, 13, 3.4)
lane(MAL1, "Now travel east", "Malacca has never been closed+30", ships=34, period=40, seed=81)
lane(MAL2, "Now travel east", "Malacca has never been closed+30", ships=34, period=40, color="white", seed=82)
place("the Indonesian island", [101.3, 5.0], "MALAYSIA", "At its southern end", kind="land")
place("the Indonesian island", [99.3, 1.6], "SUMATRA", "At its southern end", kind="land")
place("Strait of Malacca", [99.4, 3.5], "STRAIT OF MALACCA", "At its southern end")
counter("In twenty twenty-five, more", "It carried", [
    {"at": "one hundred and two thousand", "value": 102500, "label": "SHIPS IN 2025", "count": 1.4},
    {"at": "almost three hundred", "value": 280, "prefix": "~", "label": "EVERY DAY", "count": 0.8}])
bars.append({"at": "It carried", "until": "At its southern end", "kicker": "OIL, MILLION BARRELS A DAY", "title": "Busier than Hormuz", "y": 520,
             "rows": [{"at": "twenty-three million", "label": "STRAIT OF MALACCA", "value": 23.2, "text": "23.2M"},
                      {"at": "even more than Hormuz", "label": "HORMUZ (BEFORE THE WAR)", "value": 20.9, "text": "20.9M", "color": "white"}]})
cam("feeding China", 114, 22, 55, 2.2)
regions.append({"at": "feeding China", "until": "At its southern end", "countries": ["China", "Japan", "South Korea"], "color": "gold"})
cam("At its southern end", 103.78, 1.2, 1.3, 2.6)
place("near Singapore", [103.82, 1.37], "SINGAPORE", "Chinese leaders", kind="land")
place("near Singapore", [104.05, 1.05], "BATAM", "Chinese leaders", kind="land", size=30)
card("under three kilometres", "Chinese leaders", "THE PHILLIPS CHANNEL", "Under 3 km wide", "the main channel off Singapore", y=720)
lane([[103.2, 1.12], [103.55, 1.13], [103.75, 1.16], [104.0, 1.2], [104.3, 1.3]], "At its southern end", "Chinese leaders", ships=22, period=14, size=2.2, seed=87)
lane([[104.3, 1.24], [104.0, 1.15], [103.75, 1.12], [103.55, 1.09], [103.2, 1.08]], "At its southern end", "Chinese leaders", ships=22, period=14, size=2.2, color="white", seed=88)
cam("Chinese leaders", 104, 14, 55, 2.6)
regions.append({"at": "Chinese leaders", "until": "Malacca has never been closed", "countries": ["China"], "color": "red"})
card("Malacca Dilemma", "It's one reason", "BEIJING'S FEAR", "The Malacca Dilemma", "cut the strait, cut China's oil", y=720)
cam("It's one reason", 88, 15, 60, 2.4)
routes.append({"id": "myanmar", "pts": [MYANMAR[0] + ["pipelines through Myanmar"]] + MYANMAR[1:-1] + [MYANMAR[-1] + ["ports around+0.5"]], "until": "The last of the big four"})
marker("pipelines through Myanmar", [93.55, 19.43], "KYAUKPHYU", "pipelines to China", until="Malacca has never been closed", side="left")
marker("ports around the Indian Ocean", [62.3, 25.1], "GWADAR", color="gold", until="Malacca has never been closed", side="left")
marker("ports around the Indian Ocean+0.3", [81.1, 6.1], "HAMBANTOTA", color="gold", until="Malacca has never been closed", below=True)
cam("Malacca has never been closed", 101, 3.6, 16, 2.4)

# ================= 4. PANAMA (419 - 511s) =================
title("watched stretch of water in Asia+1.4", "The last of the big four+1.0", "CHOKEPOINT 4 OF 4", "The Panama Canal", "threatened by the weather")
cam("watched stretch of water in Asia+1.4", -60, 12, 150, 3.4)
cam("The Panama Canal cuts", -79.73, 9.2, 1.5, 3.0)
lane(PANAMA, "The Panama Canal cuts", "Even a canal built by people", canal=8, ships=10, period=34, color="white", seed=91,
     thin={"at": "to just twenty-two", "keep": 0.55})
place("The Panama Canal cuts", [-79.72, 9.5], "CARIBBEAN SEA", "It was brutally hard", size=28)
place("The Panama Canal cuts", [-79.42, 8.86], "PACIFIC OCEAN", "It was brutally hard", size=28)
measures.append({"at": "eighty kilometres", "until": "saving ships", "a": [-79.92, 9.36], "b": [-79.53, 8.92], "text": "80 KM", "side": -1})
cam("saving ships", -78, -14, 140, 2.4)
routes.append({"id": "roundsa", "style": "dash", "pts": [ROUND_SA[0] + ["saving ships"]] + ROUND_SA[1:-1] + [ROUND_SA[-1] + ["South America"]], "until": "France tried first+0.5"})
routes.append({"id": "viapanama", "pts": [VIA_PANAMA[0] + ["a voyage of"]] + VIA_PANAMA[1:-1] + [VIA_PANAMA[-1] + ["thousands of miles"]], "until": "France tried first+0.5"})
dates.append({"at": "France tried first", "text": "1880s"})
cam("France tried first", -79.72, 9.15, 2.2, 2.4)
card("France tried first", "The United States took over", "1881 - 1889", "The French attempt", "an estimated 20,000 workers died", y=720)
dates.append({"at": "opened the canal", "text": "1914"})
marker("opened the canal", [-79.72, 9.12], "OPENED 1914", until="But Panama isn't flat")
dates.append({"at": "But Panama isn't flat", "text": ""})
cam("But Panama isn't flat", -79.75, 9.13, 1.1, 2.0)
marker("giant locks", [-79.92, 9.27], "GATUN LOCKS", color="gold", until="Those locks run", side="left")
marker("giant locks+0.4", [-79.59, 9.02], "MIRAFLORES LOCKS", color="gold", until="Those locks run", below=True)
place("artificial lake", [-79.86, 9.2], "GATUN LAKE", "So when the rain stops", size=30)
card("Ships are lifted", "Those locks run", "THE LOCKS", "+26 metres", "up to Gatun Lake, then back down", y=720)
counter("Every ship that passes", "So when the rain stops", [{"at": "two hundred million", "value": 200, "suffix": "M", "label": "LITRES OF FRESH WATER PER SHIP", "count": 1.2}])
dates.append({"at": "In twenty twenty-three, El", "text": "2023"})
card("worst drought", "The canal cut", "EL NIÑO", "Worst drought in 70 years", "October 2023: the driest on record", y=720)
bars.append({"at": "The canal cut", "until": "This year", "kicker": "DAILY CROSSINGS", "title": "Panama in the drought", "max": 40,
             "rows": [{"at": "thirty-six", "label": "NORMAL", "value": 36, "text": "~36"},
                      {"at": "twenty-two", "label": "DECEMBER 2023", "value": 22, "text": "22", "color": "red"}]})
cam("Ships waited", -79.8, 9.55, 2.6, 1.8)
lane(PANAMA_QUEUE, "Ships waited", "This year", ships=14, period=8, color="white", seed=95, block={"at": "Ships waited+0.2", "pt": 2, "gap": 0.06})
dates.append({"at": "This year", "text": "2026"})
cam("This year", -79.75, 9.2, 1.6, 2.0)
counter("Between May and August", "The canal says", [{"at": "a third below", "value": 34, "prefix": "-", "suffix": "%", "label": "RAINFALL, MAY TO AUG 2026", "count": 1.0}])
cam("planning a new reservoir", -79.95, 9.05, 2.0, 2.2)
marker("new reservoir", [-80.15, 8.95], "RIO INDIO", "planned reservoir", until="Even a canal built", side="left")
card("that reservoir would flood", "Even a canal built", "THE TRADE-OFF", "3,000+ families", "would lose their land", y=720)
cam("Even a canal built", -79.7, 9.1, 6, 2.2)

# ================= THE REST + WHY IT MATTERS (511 - 564s) =================
dates.append({"at": "can run dry+1.4", "text": ""})
title("can run dry+1.4", "And those are just+0.8", "BEYOND THE BIG FOUR", "The Rest of the Map")
cam("can run dry+1.4", 20, 35, 120, 3.0)
cam("Grain from the Black Sea", 28.6, 40.9, 5.0, 2.4)
lane([[29.6, 42.8], [29.15, 41.3], [29.05, 41.1], [28.98, 41.0], [28.5, 40.72], [27.0, 40.45], [26.5, 40.12], [26.1, 39.9], [25.4, 39.4]],
     "Grain from the Black Sea", "The Strait of Gibraltar", ships=16, period=26, seed=101)
marker("Bosporus", [29.05, 41.1], "BOSPORUS", "under 1 km wide", until="The Strait of Gibraltar")
cam("The Strait of Gibraltar", -5.5, 36.0, 6, 2.0)
lane([[-12, 35.8], [-5.6, 35.95], [0, 36.5], [5, 37.3]], "The Strait of Gibraltar", "The Dover Strait", ships=14, period=22, seed=102)
marker("Gibraltar", [-5.6, 35.95], "GIBRALTAR", until="The Dover Strait", below=True)
cam("The Dover Strait", 1.2, 50.8, 6, 2.0)
lane([[-5, 48.8], [-1, 50.15], [1.4, 50.95], [3, 51.6], [4, 52]], "The Dover Strait", "And the Taiwan Strait", ships=16, period=20, seed=103)
lane([[4, 52.1], [2.8, 51.75], [1.2, 51.1], [-1.2, 50.35], [-5.2, 49.0]], "The Dover Strait", "And the Taiwan Strait", ships=16, period=20, color="white", seed=104)
marker("Dover", [1.4, 51.0], "DOVER STRAIT", until="And the Taiwan Strait")
cam("And the Taiwan Strait", 119.8, 24.2, 9, 2.4)
lane([[114, 22], [118, 23.4], [119.6, 24.4], [121.2, 26.5], [122.5, 30.5]], "And the Taiwan Strait", "So why should you care", ships=20, period=22, seed=105)
lane([[122.3, 30.7], [121, 26.8], [119.4, 24.6], [117.8, 23.2], [114.2, 21.8]], "And the Taiwan Strait", "So why should you care", ships=20, period=22, color="white", seed=106)
marker("Taiwan Strait", TAIWAN, "TAIWAN STRAIT", "one of the tensest borders", until="So why should you care", side="left")
cam("So why should you care", 35, 20, 240, 2.8)
lane(AE, "So why should you care", "Countries are scrambling", ships=34, period=80, seed=111, thin={"at": "When ships sail around Africa", "keep": 0.15})
lane(GULF_ASIA[10:][::-1][:1] + CAPE, "So why should you care", "Countries are scrambling", ships=34, period=80, seed=112)
lane(PACIFIC, "So why should you care", "Countries are scrambling", ships=14, period=60, seed=113)
card("They end up in your shopping basket", "When ships sail", "WHY IT MATTERS", "From the map to your basket", y=720)
card("When ships sail around Africa", "When insurers", "1 · FREIGHT", "Longer voyages cost more", "fuel and time go into freight rates", y=720)
cam("When insurers", 52, 22, 90, 3.0)
cam("And when oil jumps", 35, 20, 220, 3.0)
card("When insurers", "And when oil jumps", "2 · INSURANCE", "War-risk premiums spike", "and get passed down the line", y=720)
card("And when oil jumps", "the food it grows+1", "3 · OIL", "Everything moved costs more", "plane tickets, fertiliser, food", y=720)

# ================= OUTRO (564 - end) =================
title("the food it grows+1.2", "Countries are scrambling+0.8", "WHAT COMES NEXT", "Building Around the Choke")
cam("the food it grows+1.2", 58, 22, 70, 3.0)
routes.append({"id": "adcop", "pts": [ADCOP[0] + ["More pipelines"]] + ADCOP[1:-1] + [ADCOP[-1] + ["skip the straits"]], "until": "But geography is stubborn"})
routes.append({"id": "eastwest2", "pts": [EAST_WEST[0] + ["More pipelines"]] + EAST_WEST[1:-1] + [EAST_WEST[-1] + ["skip the straits"]], "until": "But geography is stubborn"})
marker("Ports on new coasts", [56.34, 25.12], "FUJAIRAH", until="Even shipping over", side="right", below=True)
marker("Ports on new coasts+0.3", [62.3, 25.1], "GWADAR", until="Even shipping over")
cam("Even shipping over the top", 95, 69, 200, 3.0)
routes.append({"id": "nsr", "pts": [NSR[0] + ["over the top of the world"]] + NSR[1:-1] + [NSR[-1] + ["for part of the year"]], "until": "No spare Suez"})
place("Arctic ice melts", [85, 79], "ARCTIC OCEAN", "No spare Suez")
marker("Northern Sea Route", [110, 77], "NORTHERN SEA ROUTE", "open part of the year", until="No spare Suez", below=True)
cam("But geography is stubborn", 40, 25, 150, 2.6)
marker("no second Strait of Hormuz", HORMUZ, "HORMUZ", color="red", until="some of them only")
marker("No spare Suez", SUEZ_PT, "SUEZ", color="red", until="some of them only", side="left")
cam("For now, the world economy", 20, 22, 260, 2.8)
lane(AE, "For now, the world economy", "end", ships=40, period=80, seed=121)
lane(GULF_ASIA, "For now, the world economy", "end", ships=30, period=70, seed=122)
lane(PACIFIC, "For now, the world economy", "end", ships=16, period=60, seed=123)
for i, (pt, name, side) in enumerate([(HORMUZ, "HORMUZ", "right"), (BAB, "BAB EL-MANDEB", "left"), (MALACCA, "MALACCA", "right"),
                                      (PANAMA_PT, "PANAMA", "right"), (SUEZ_PT, "SUEZ", "left")]):
    marker(f"a few narrow gaps+{i * 0.3:.2f}", pt, name, color="gold", until="Five years ago", side=side)
cam("Five years ago", 32.52, 30.1, 3.0, 2.8)
vessels.append({"at": "one ship stuck", "until": "In twenty twenty-six, we're", "lon": 32.572, "lat": 30.03, "rot": -18, "size": 110})
lane(SUEZ, "Five years ago", "In twenty twenty-six, we're", canal=9, ships=0, line=False)
cam("In twenty twenty-six, we're", 56.3, 26.4, 6, 2.6)
regions.append({"at": "closed on purpose", "until": "So the next time", "countries": ["Iran"], "color": "red"})
marker("closed on purpose", HORMUZ, "", color="red", until="So the next time")
cam("So the next time", 40, 22, 240, 3.2)
title("to blame+1.0", None, "", "The Narrow Gaps That Run the World", "Current as of late September 2026  ·  Thanks for watching")

spec["waters"] = [
    {"pts": [[32.29, 30.43], [32.33, 30.445], [32.38, 30.42], [32.44, 30.37], [32.49, 30.31], [32.505, 30.27], [32.47, 30.255], [32.42, 30.28],
             [32.36, 30.33], [32.31, 30.38]]},  # Great Bitter Lake
    {"pts": [[-79.93, 9.26], [-79.87, 9.3], [-79.8, 9.255], [-79.76, 9.195], [-79.72, 9.145], [-79.695, 9.1], [-79.745, 9.075], [-79.82, 9.115],
             [-79.9, 9.1], [-79.98, 9.14], [-80.02, 9.2]]},  # Gatun Lake
]
spec.update({
    "dateLabel": "DATELINE", "endHit": "last+0.4", "tail": 5.5,
    "detail": [[31.8, 29.0, 33.4, 32.0], [54.5, 25.0, 58.0, 27.6], [42.5, 11.5, 44.5, 13.8], [102.5, 0.6, 105.0, 2.0],
               [-80.5, 8.4, -79.2, 9.9], [25.5, 39.5, 30.0, 42.0], [-7.0, 35.5, -4.5, 36.5], [0.5, 50.3, 2.5, 51.5]],
    "camera": camera, "lanes": lanes, "routes": routes, "markers": markers, "regions": regions, "places": places,
    "measures": measures, "vessels": vessels, "bars": bars, "counters": counters, "cards": cards, "titles": titles, "dates": dates,
})
(HERE / "short.json").write_text(json.dumps(spec, indent=1, ensure_ascii=False), encoding="utf-8")
print(f"{len(camera)} camera keys, {len(lanes)} lanes, {len(markers)} markers, {len(cards)} cards, {len(bars)} bar charts")
