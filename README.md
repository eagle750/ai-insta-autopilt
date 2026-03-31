# AI Instagram Autopilot

Pipeline: **discover topics** → **plan slot** → **Claude** writes content → **Gemini** (images) or **Puppeteer** (fallback) → **R2** → **publish**.

### Schedule: single vs carousel vs reel (`src/config.ts`)

Edit **`AGENT_CONFIG.postingSlots`**: each entry has **`format`**: **`"single"`**, **`"carousel"`** (optional **`carouselSlides`**), or **`"reel"`**. **Visual theme is light editorial only** (warm off-white cards, indigo/coral/teal accents) for singles, carousels, reel frames, and story stills — no dark/neon mode.

Example:

```ts
postingSlots: [
  { index: 0, time: "09:00", format: "single" },
  { index: 1, time: "13:00", format: "carousel", carouselSlides: 3 },
  { index: 2, time: "19:00", format: "reel" },
],
```

- **`single` + Gemini:** one image → `publishSingleImage`.
- **`carousel` + Gemini:** `generateCarouselImagePack` → N images → `publishCarousel`. Env **`GEMINI_CAROUSEL_SLIDES`** (1–8) **overrides** the slot’s `carouselSlides` when set.
- **`reel`:** `writeReelVideoPlan` → frames → MP4 → optional **background music** (ffmpeg) → `publishReel`.
- Gemini failure on feed slots → Puppeteer **single** template only.

**Local AI video (Veo, not published):** `npm run sample:ai-video` or **`npm run video:avatar-tech`** — **~5s** (default) vertical clip with a **fixed text “avatar”** (teen host + full room) explaining a **tech topic**. Set **`SAMPLE_VIDEO_TOPIC`** or **`VIDEO_TOPIC`**. Optional **`AVATAR_IMAGE_PATH`**, **`SAMPLE_VIDEO_DURATION`** (4–8 target; API may use 6/8 + ffmpeg trim). See **`assets/avatar/README.md`**.

**One Veo segment (test quality):** **`npm run video:one-segment`** — single **~6s** clip with a **diagram-heavy RAG prompt** (documents → particles → embedding dots → query + nearest neighbors), **silent AAC** (no Veo garbage audio unless **`VEO_GENERATE_AUDIO=1`**), long-form **negative prompt**. Output **`output/one-segment-rag.mp4`**. Override with **`ONE_SEGMENT_PROMPT`**, **`ONE_SEGMENT_SECONDS`**, **`ONE_SEGMENT_OUT`**.

**~30s multi-segment video (plan → approve → generate):**
1. **`npm run video:long-plan`** — Claude writes **`output/long-video-plan.json`** and prints a **title / logline / 5 beats** (no Veo yet). Prompts must include **on-screen / hologram diagrams**, not talking-head-only. Optional **`LONG_VIDEO_TOPIC`** to steer the idea.
2. You **approve** the idea (in chat or by editing the JSON if you want).
3. **`npm run video:long-generate`** — **5× Veo** (~6s each, stitched ≈30s) → **`output/long-video-final.mp4`**. Set **`LONG_VIDEO_OUT`** to change path. **5× Veo cost** + needs **`GEMINI_API_KEY`** (and **`ANTHROPIC_API_KEY`** for step 1).

Veo is **paid**; [video docs](https://ai.google.dev/gemini-api/docs/video).

**Env:** `GEMINI_API_KEY`, optional **`GEMINI_IMAGE_MODEL`**, **`GEMINI_IMAGE_SIZE`** (`1K` \| `2K` \| `4K`, default `4K`), optional **`GEMINI_CAROUSEL_SLIDES`** override for carousel slots. **`POSTING_SLOT=0|1|2`** forces a slot index for local tests. **`FORCE_TOPIC="…"`** locks the planner to that theme (e.g. AI architecture of different products); trending is optional context only. **`CAROUSEL_BRIEF_FILE=assets/briefs/your.txt`** appends a mandatory per-slide brief for exact carousel replays (see `assets/briefs/oauth-2-zoom-carousel-light-replay.txt`).

**Reels:** **`REEL_BRIEF_FILE=assets/briefs/your.txt`** loads a mandatory teaching outline (exactly **5** dense slides + insight; omit stats). **`REEL_DENSE_REEL_UI=1`** (or setting `REEL_BRIEF_FILE`) adds **full-frame + mock editor/terminal/Git UI** instructions to each Gemini reel frame. Example: `POSTING_SLOT=2` with `FORCE_TOPIC` + `REEL_BRIEF_FILE=assets/briefs/claude-code-reel-brief.txt`.

**Reels + music:** Set **`REEL_BACKGROUND_MUSIC`** to a path of an **MP3/M4A/WAV** you have rights to (e.g. `assets/music/bed.mp3`). ffmpeg loops it to the video length, mixes at low volume, and fades in/out. Tune with **`REEL_MUSIC_VOLUME`** (`0.12` or `12` for 12%). See `assets/music/README.md`. Reel copy respects **`FORCE_TOPIC`** and uses extra structure when the planned category is **`ai_architecture`**.

**Instagram Stories (24h):**
- **`STORY_ONLY=1`** — publish **only** a Story (one **3:4** Gemini still from hook + topic). **No feed post, no carousel, no reel.** Use with `POSTING_SLOT=…` only to pick slot index for logging/R2 paths; nothing hits the grid.
- **`POST_INSTAGRAM_STORY=1`** — **after** a normal run, also post a story (reel → same MP4 as story; single/carousel → extra 3:4 still). Do **not** use this if you want story-only.

Captions are **not** shown on stories via the API. Late.dev: `contentType: "story"`; Meta: `media_type: STORIES`.

**Copy review (spelling / grammar) before Gemini:** Enabled by default. After planning, **Claude** cleans `hook`, `topic`, and `angle`. **Stories** get **`storySelfContainedCopy`**: **headline + lead + 3 bullets + takeaway** (self-contained, dense layout) rendered verbatim in the graphic. **Singles & carousels** get the full **Gemini image prompt** proofread. Set **`SKIP_COPY_REVIEW=1`** to disable (not recommended). See `src/create/copy-review.ts`.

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

## Vercel UI (Post Type + Scheduling)

This repo now includes a lightweight control panel at `/` (`index.html`) for:
- selecting **single / carousel / reel / story**
- optional **brief files**, **topic override**, **carousel slides**, **reel renderer**
- **Post Now** (dispatches GitHub `workflow_dispatch`)
- generating a **Vercel Cron path** for scheduled runs

### Required Vercel env vars
- `GITHUB_WORKFLOW_TOKEN` — GitHub PAT with Actions workflow dispatch permission
- `GITHUB_REPO` — `owner/repo` (example: `eagle750/ai-insta-autopilt`)
- `GITHUB_WORKFLOW_FILE` — optional, default `instagram-agent.yml`
- `GITHUB_WORKFLOW_REF` — optional, default `main`
- `CRON_SECRET` — secret token used by `/api/cron-run`

### Optional: no GitHub Actions (worker mode)
If GitHub Actions billing/limits block runs, point Vercel to a worker service instead.

- Set in Vercel:
  - `WORKER_WEBHOOK_URL` — e.g. `https://your-worker.up.railway.app/run`
  - `WORKER_WEBHOOK_TOKEN` — bearer token for worker auth
  - `CRON_SECRET` — still used for `/api/cron-run`
- Keep GitHub vars unset; API will auto-use worker mode when `WORKER_WEBHOOK_URL` is present.

Worker service in this repo:
- start command: `npm run worker:start`
- endpoint: `POST /run` with payload `{ "inputs": { ... } }` (same workflow-style inputs)
- auth: set `WORKER_RUNNER_TOKEN` in worker env, and same value as Vercel `WORKER_WEBHOOK_TOKEN`
- healthcheck: `GET /health`

### Deploy to Vercel
1. Import this repo in Vercel.
2. Set the env vars above in Vercel Project Settings.
3. Deploy.
4. Open `/` and use **Post Now** to trigger a run.
5. For schedules, generate a cron path from the UI and add it in Vercel Cron Jobs.

### Workflow dispatch inputs
`instagram-agent.yml` now accepts `workflow_dispatch` inputs:
- `posting_slot`
- `story_only`
- `carousel_slides`
- `force_topic`
- `carousel_brief_file`
- `reel_brief_file`
- `reel_renderer`
