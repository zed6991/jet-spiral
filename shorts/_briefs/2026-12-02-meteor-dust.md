# Brief: meteor-dust ("Shooting Stars Are Just Dust ☄️"), 2 Dec 2026

## 1. Topic and why now
- **Trend:** the Geminids. "geminids meteor shower" was a rising Google Trends query (IN, 200+) on 2 Dec 2026, next to
  NASA's "What's Up: December 2026" skywatching guide.
- **Timing:** the shower peaks on the night of 13–14 Dec 2026 (EarthSky: about 05:44 UTC on 14 Dec; IMO: about 14:00 UTC).
  The Moon is a thin crescent at the peak. The Short publishes on 10 Dec, 3–4 days before the peak.
- **Shelf life:** the mechanism (dust, not friction) is evergreen.
- **Curiosity angle:** "you've been wrong about shooting stars". A shooting star is a speck of dust about the size of a
  grain of sand, and it glows because the air in front gets crushed, not from friction.

**Scores (out of 5 per criterion: hook, trend, visual, fit, shelf life, audience):**

| Pick | Hook | Trend | Visual | Fit | Shelf life | Audience | Total |
|---|---|---|---|---|---|---|---|
| **meteor-dust** | 5 | 4 | 5 | 5 | 4 | 5 | **28** |
| Earthquake early warning ("why your phone buzzes before the shaking"; from "terremoto" in US Trends, 5000+) | 4 | 4 | 4 | 4 | 5 | 4 | 24 |
| "Why heat waves kill at night" (from "heat wave", GB) | 3 | 3 | 3 | 4 | 3 | 3 | 19 |

The heat-wave idea was also dropped because it is close to medical advice.

## 2. Title
- **Chosen:** "Shooting Stars Are Just Dust ☄️".
- **Alternates:** "That Shooting Star Is a Grain of Sand ☄️"; "Shooting Stars Don't Burn From Friction 🔥".

## 3. Retention design
- **Frame 0:** an extreme close-up of the glowing nose of the grain, with molecules and a trail already streaming.
  Title: SHOOTING STAR?
- **Open loop:** "Most people think… friction. Nope." It pays off at "The air around it glows".
- **Second loop:** the date and practical tip (peak night card, after midnight, dark sky).
- **Pacing:** 11 scenes, a cut every 2–5 s, stamps on NOPE / CRUSHED, live counters (35 km/s, 2,000+°C, 120/hr).
- **Ending:** pushes back into the frame-0 close-up, so the replay loops.

## Re-cut on 2 Dec, after the channel retention pull (see memory `channel-retention-dec2026`)
**Why:** the data showed two drop-off points. Only 33-60% of viewers stay past the first seconds, and weak Shorts lose
about 40% of the rest at seconds 4-10.

**Changes:**
- **Title:** "You've Been Wishing on Dust ☄️".
- **Frame 0:** a big fireball already mid-flight over the hillside, with the title YOU WISHED ON THIS and a personal,
  surprising first line.
- **Pacing:** the "how" (crushed air) is held back to about 45% of the film.
- **Length:** 91 words and 33.7 s of narration.
- **Ending:** returns to the frame-0 sky, with the fireball re-entering on the same path, so the replay loops.

**Final script:**
> You've wished on a shooting star. You were wishing on a speck of dust. Most people think it burns up from friction.
> Wrong. It hits the air about forty times faster than a rifle bullet. So fast, the air can't escape. It gets crushed.
> Thousands of degrees. The dust boils away, and the air around it glows. Every December, Earth smashes through a trail
> of this dust. The Geminids. Up to a hundred and twenty an hour. Look up after midnight. Every streak is a speck of
> dust, outshining the stars.

## 4. Narration, first version (106 words, tempo 1.0; replaced by the re-cut above)
> That shooting star? It's a speck of dust, about the size of a grain of sand. Most people think it burns up from
> friction. Nope. It hits the air about forty times faster than a rifle bullet. The air can't get out of the way. It
> piles up and gets crushed, thousands of degrees hot. The dust boils away. The air around it glows. Every December,
> Earth ploughs through dust from an asteroid called Phaethon. That's the Geminids, up to a hundred and twenty an hour.
> Look up after midnight, away from city lights. Every streak is a speck of dust, shining brighter than a star.

**Voice:** Chatterbox clone of L3000. The natural settings from padlock-hole: exaggeration 0.55, cfg 0.32,
`voice_fx: natural`, `naturalPauses`.

## 5. Scenes

| # | Type | Cue (`at`) | Camera | What's on screen |
|---|---|---|---|---|
| 1 | hook | `start` | close-up of the nose, pulling back | glowing grain |
| 2 | scale | `It's a speck` | macro on a mm ruler | dust speck next to a sand grain, "≈ 1 MM" |
| 3 | myth | `Most people` | side view, glow dimmed | FRICTION? then a red NOPE stamp with a shake |
| 4 | speed | `It hits` | wide tracking shot | molecules streaking past, 35 km/s card, ≈40× A RIFLE BULLET |
| 5 | pile | `The air can't` | head-on 3/4 view | molecules squashing against the nose, ring "air molecules" |
| 6 | crush | `It piles` | push-in, flash | shock flares, temperature counter to 2,000+°C |
| 7 | boil | `The dust boils` | orbit | nose melts, trail grows; DUST BOILS then AIR GLOWS |
| 8 | earth | `Every December` | space | Earth and the dust ribbon; callouts for Phaethon and EARTH |
| 9 | sky | `That's the Geminids` | night hillside tilting up | 2D meteors from the radiant, "UP TO 120 / hr" |
| 10 | tip | `Look up` | low angle past pines | PEAK NIGHT DEC 13–14, 2026 card |
| 11 | end | `Every streak` | pushes back to the hook shot | — |

## 6. Kit `engine/web/js/rl-meteor.js`
- **Base:** started from `rl-comet.js` (space env, stars, volume) and `rl-padlock.js` (studio rig, helpers).
- **Modes (uScene):**
  - **0 grain:** an fbm rock with mineral flecks and metal glints, a melting nose (emit) and molecules as a jittered
    domain repetition, compressed near the nose. The volume holds the shock shell, the crushed layer and the fbm trail.
  - **1 ruler:** steel ruler with mm ticks, a quartz sand grain (sss) and a dark speck, on a walnut desk.
  - **2 Earth:** procedural land, ocean, clouds and night lights, an atmosphere rim and a sparkly ribbon volume, plus
    Phaethon.
  - **3 hillside:** fbm hills with frost, pines on random cells, stars and the Milky Way.
- **Detail standard:** the grain has three noise scales, flecks and glints. The ruler has ticks, a brushed finish and a
  wood desk under it.
- **Look:** black space by default; scene 2 of `short.json` overrides it with a studio backdrop.

## 7. Sources (2+ per fact)
- **Size, a grain of sand, ≤ 1 mm:** Britannica (Meteor and meteoroid); Wikipedia (Meteor).
- **Not friction, compressed air:** Wikipedia (Meteor, ram pressure); Scientific American (The science of shooting
  stars).
- **Speed, ~35 km/s (NASA: 33.8–35 km/s, 78,000 mph):** NASA Science (Geminids); NASA Watch the Skies.
- **Rifle bullet:** about 0.9 km/s, so 35/0.9 ≈ 39×, said as "about forty times".
- **Thousands of degrees:** Wikipedia (Meteor: surface above 2,000 K, then ablation); Britannica.
- **Burn-up height, 40–55 mi:** NASA Watch the Skies ("how low do they go").
- **Phaethon, a rocky active asteroid or possible "rock comet":** NASA Science (Geminids); Science News.
- **Up to 120/hr from a dark site, peak 13–14 Dec 2026, thin Moon:** NASA; EarthSky; Royal Museums Greenwich.

## 8. Upload
See `shorts/meteor-dust/upload.txt`.
