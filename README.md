# AI Instagram Autopilot

Pipeline: **discover topics** → **plan slot** → **Claude** writes content → **Gemini** (images) or **Puppeteer** (fallback) → **R2** → **publish**.

### Schedule: single vs carousel vs reel (`src/config.ts`)

Edit **`AGENT_CONFIG.postingSlots`**: each entry has **`format`**: **`"single"`** (one square image), **`"carousel"`** (swipe post; optional **`carouselSlides`**, default from **`carouselDefaults.slides`**), or **`"reel"`** (vertical video). For **`single`** + Gemini, optional **`theme`**: **`"light"`** (warm off-white editorial) or **`"dark"`** (neon-on-navy); if omitted, uses **`feedDefaults.theme`**.

Example:

```ts
postingSlots: [
  { index: 0, time: "09:00", format: "single", theme: "light" },
  { index: 1, time: "13:00", format: "carousel", carouselSlides: 3 },
  { index: 2, time: "19:00", format: "reel" },
],
```

- **`single` + Gemini:** one image → `publishSingleImage`.
- **`carousel` + Gemini:** `generateCarouselImagePack` → N images → `publishCarousel`. Env **`GEMINI_CAROUSEL_SLIDES`** (1–8) **overrides** the slot’s `carouselSlides` when set.
- **`reel`:** `writeReelVideoPlan` → frames → MP4 → optional **background music** (ffmpeg) → `publishReel`.
- Gemini failure on feed slots → Puppeteer **single** template only.

**Env:** `GEMINI_API_KEY`, optional **`GEMINI_IMAGE_MODEL`**, **`GEMINI_IMAGE_SIZE`** (`1K` \| `2K` \| `4K`, default `4K`), optional **`GEMINI_CAROUSEL_SLIDES`** override for carousel slots. **`POSTING_SLOT=0|1|2`** forces a slot index for local tests. **`FORCE_TOPIC="…"`** locks the planner to that theme (e.g. AI architecture of different products); trending is optional context only.

**Reels + music:** Set **`REEL_BACKGROUND_MUSIC`** to a path of an **MP3/M4A/WAV** you have rights to (e.g. `assets/music/bed.mp3`). ffmpeg loops it to the video length, mixes at low volume, and fades in/out. Tune with **`REEL_MUSIC_VOLUME`** (`0.12` or `12` for 12%). See `assets/music/README.md`. Reel copy respects **`FORCE_TOPIC`** and uses extra structure when the planned category is **`ai_architecture`**.

**SDK:** This repo uses **`@google/genai`** (current JS SDK for native image output). The older `@google/generative-ai` package does not expose the same image modality API.

## Image stack

| File | Role |
|------|------|
| `src/generate/html-templates.ts` | All visual templates (architecture, cheat sheet, comparison, fact, code tip, timeline) |
| `src/generate/image-renderer.ts` | `renderToImage(html)`, optional `previewDiagram`, local `outputPath` |
| `src/create/diagram-writer.ts` | `generateDiagramData(topic, trendContext)` → JSON |
| `src/preview.ts` | Local PNG previews without posting — `npm run preview` |
| `src/generate/ai-image-renderer.ts` | `generateImage()` / `previewAIImage()` via Gemini |
| `src/create/image-prompt-writer.ts` | `generateImagePrompt` / `generateCarouselImagePack` — Claude → Gemini |
| `src/preview-ai.ts` | One-shot Gemini infographic test — `npm run preview:ai` |

## Reel stack

| File | Role |
|------|------|
| `src/generate/reel-templates.ts` | `reelFrames(plan)` → HTML fragments for vertical slides |
| `src/generate/reel-renderer.ts` | `renderReel(frames, outPath)` → Puppeteer screenshots + ffmpeg |
| `src/create/reel-writer.ts` | `writeReelVideoPlan(...)` → structured slides + caption |

**ffmpeg** must be on `PATH` locally (e.g. macOS: `brew install ffmpeg`). GitHub Actions installs it via `apt-get install -y ffmpeg`.

**Not ByteByteGo clone:** warm off-white canvas, indigo–coral–teal accent bar, six formats for feed variety.

## Setup

From repo root (where `package.json` lives):

1. Secrets in `.env.agent` (gitignored), including **`GEMINI_API_KEY`** for AI images (optional; without it, Puppeteer-only).
   - **GitHub Actions:** add repo secrets **`GEMINI_API_KEY`** (and optional **`GEMINI_IMAGE_MODEL`**) — the workflow passes them into the agent. If you skip this, **scheduled posts always use HTML/Puppeteer**, even with a local `.env.agent`.
   - If Gemini returns **429 / quota**, the agent **falls back to Puppeteer** (that’s why posts can still look like templates). Check [rate limits](https://ai.dev/rate-limit) and billing in Google AI Studio.
2. `npm install`
3. `npm run preview` — writes `preview/*.png` (HTML templates).
4. `npm run preview:ai` — one Gemini infographic PNG (needs `GEMINI_API_KEY`).
5. `npm run start` — full agent (or `npm run init-db` once).

## GitHub Actions

`.github/workflows/instagram-agent.yml` installs **ffmpeg**, OS libs for headless Chrome, runs `npm install`, then **`npx puppeteer browsers install chrome`**, then `npx tsx src/index.ts`. Override Chrome with **`PUPPETEER_EXECUTABLE_PATH`** if needed.
