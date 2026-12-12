# Writing explainer scripts

## The rule: explain it like you're talking to a 15-year-old

Every explainer on this channel should make sense to a smart, curious 15-year-old who has never studied the topic.
Not a child, and not an expert: someone who will happily follow a real explanation as long as nothing is hidden behind jargon.

This is the channel owner's standing direction for every script, long-form and Shorts.

### What that means in practice

- **Everyday words first.** Say "the air lets go of the ball" before (or instead of) "boundary-layer separation".
  If a technical word matters, earn it: explain the idea, *then* give it its name ("...that's called aquaplaning").
- **One idea at a time.** One sentence, one step. If a sentence needs a comma to hold two facts, split it.
- **Picture it.** Tie every number to something they can see: "under 3 km, a gap you could walk across in forty minutes",
  "a fifth of all the oil the world burns". A bare number is forgettable; a comparison sticks.
- **Answer "so what?"** Every fact should connect to why it matters to them: grip in the rain, the price at the pump,
  whoever's working down the manhole.
- **Cause, then effect.** Explain *why* before *what happens*: "the dimples stir up the air... so the air lets go later... so the wake shrinks".
- **No talking down.** 15-year-olds notice. Keep it confident and a little witty, never "kids, did you know...".
- **The narration and the picture say the same thing.** If a word needs the viewer to understand a diagram, the diagram
  appears on that word (cue it in `short.json`). The video should still make sense with the sound off: key ideas get an
  on-screen label or banner.

### Before and after

| Too technical | 15-year-old level |
|---|---|
| "Dimples induce a turbulent boundary layer that delays flow separation, reducing pressure drag." | "The dimples stir up a thin layer of air that clings to the ball for longer... so the air lets go later, the wake shrinks, and so does the drag." |
| "Hydroplaning occurs when a fluid film exceeds the tread's drainage capacity." | "A smooth tyre can ride up onto a thin film of water. The rubber isn't touching the road anymore, so steering and braking stop working." |
| "A circle has constant width." | "A circle is the same width in every direction, so no matter how you turn it, it can never fall in." |

A good test: read the line out loud and ask, *could a 15-year-old explain this back to a friend straight after?*

## Structure

**Shorts (about 30 seconds, roughly 90-100 words):**
1. **Hook (first 1.5 s):** a question or a surprising claim, with a striking first frame ("Why do tyres have grooves?").
2. **The surprise / setup:** the thing that doesn't seem to make sense yet.
3. **The explanation:** 2-4 cause-and-effect steps, each with its own shot.
4. **The payoff:** the answer in one line, plus a bonus fact or a line that loops back to the start.

**Long-form (10-15 minutes):** a cold open story, then chapters of one idea each, each with its own title card, and an ending
that ties back to the viewer's own life. Chapter breaks are marked in `script.txt` with two blank lines.

## Mechanics

- **Numbers as words:** "three hundred and thirty billion", not "330 billion", so the voice and the word timings agree.
  The on-screen counters and banners show the digits.
- **Pace:** the narrator runs at about 3 words a second: 30 s is roughly 90-100 words; 10 minutes is about 1,700.
- **Ellipses (...)** mark short beats for the voice; use them at the turn of a sentence, not everywhere.
- **Facts:** every number and claim needs a source (put them in `upload.txt`). For current events, say when:
  "as of late September 2026". If a fact can't be pinned down, soften it ("about", "roughly") or cut it.
- **One voice for the channel.** Consistency matters more than any single take.

## Checklist before recording

- [ ] Could a 15-year-old follow every sentence without looking anything up?
- [ ] Is every technical word explained before (or as) it's named?
- [ ] Does every number have a picture or comparison?
- [ ] Does the first sentence make someone stop scrolling?
- [ ] Is every fact sourced in `upload.txt`?
- [ ] Read it out loud: any sentence you stumble on gets rewritten.
