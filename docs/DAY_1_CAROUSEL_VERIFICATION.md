# Day 1 carousel — verification (pre-publish)

**Brief file:** `assets/briefs/learning-ai-day-1-carousel.txt`  
**Run:** `GEMINI_CAROUSEL_SLIDES=5` + `CAROUSEL_BRIEF_FILE=assets/briefs/learning-ai-day-1-carousel.txt` + carousel slot (e.g. `POSTING_SLOT=1`).

## Content QA

| Check | Status |
|--------|--------|
| Matches `docs/LEARNING_AI_100_DAYS.md` Day 1 themes (definition, narrow AI, math/data/compute, takeaway) | ✅ |
| Light editorial theme only (per repo rules) | ✅ |
| Handle `@tech_decoded_daily` on every slide | ✅ |
| Zoom arc: slide 1 map → slides 2–4 zooms → slide 5 takeaway | ✅ |
| Typo pass (`Full-bleed`, spelling) | ✅ |
| Caption length (Instagram limit 2,200) | ✅ (~650 chars + hashtags) |
| Hashtag count | ✅ 10 tags (under common ~30 cap) |

## Caption (verbatim from brief)

```
Day 1 of Learning AI 🚀

If "AI" still feels like a buzzword, start here: what it actually is, what today's tech can (and can't) do, and the simple recipe behind the hype — patterns from data, not magic.

Swipe the map → zoom into each idea → save for the 100-day journey.
```

## Hashtags (verbatim)

`#LearningAI #AIForBeginners #ArtificialIntelligence #TechEducation #100DaysOfAI #MachineLearning #TechTips #DeveloperLife #AIExplained #STEM`

## Sign-off

- [x] Brief + caption verified (see above).
- [x] Published **2026-03-21** via `npm run start` with `GEMINI_CAROUSEL_SLIDES=5`, `CAROUSEL_BRIEF_FILE=assets/briefs/learning-ai-day-1-carousel.txt`, `POSTING_SLOT=1`, `FORCE_TOPIC=Learning AI in 100 days — Day 1: what is AI?`
- Late.dev / Instagram post id: `69bf6682c7d94b7f082b6671` (provider id — confirm in Late or Instagram app).
