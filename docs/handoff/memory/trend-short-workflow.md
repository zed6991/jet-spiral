---
name: trend-short-workflow
description: /trend-short skill (8 Nov 2026) - on-demand, fully automatic trending-curiosity Short: curiosity.py digest -> brief -> real-style build -> gates -> scheduled upload
metadata:
  type: project
---

8 Nov 2026: owner asked for an agent that checks today's trends and hands off a detailed prompt to the current workflow.
Owner chose: **fully automatic** (no approval stop), **on demand only** (no launchd/cron), **trending curiosity** (not hard news).

Built in ~/one-shot-video-local:
- `engine/tools/curiosity.py`: Google Trends RSS (geos from topic_rules.json), Wikipedia most-viewed (yesterday, falls back a day),
  Reddit top-of-week via `/top/.rss` (JSON API returns 403; RSS rate-limits, 7 s pacing + one retry, usually 4 of 6 subs),
  already-made titles, next free 14:00Z slots -> `shorts/_briefs/<date>-candidates.json` + printed digest.
- `.claude/skills/trend-short/SKILL.md`: gather -> 8 curiosity angles -> verify top 3 (2+ sources) -> score (hook, trend tie,
  visual payoff, 35 s fit, shelf life >=5 days, audience fit) -> brief `shorts/_briefs/<date>-<slug>.md` -> build -> quality
  gates (draft sheet, 0 FAIL check, final frames/LUFS) -> upload private + PUBLISH_AT next free slot. A failed gate means upload
  private and unscheduled and report why.

**Why:** owner wants hands-off output; quality gates replace the human review step.
**How to apply:** when the owner says /trend-short or "make a trending video", run the skill; don't ask for topic approval.
Related: [[real-style]], [[channel-performance]], [[local-comfyui-audio]]
