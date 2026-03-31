# Optional avatar reference image

Drop a **portrait** of your host character here (e.g. `avatar.png` — clear face, simple background).

Then set in `.env.agent`:

```bash
AVATAR_IMAGE_PATH=assets/avatar/avatar.png
```

**Note:** With a reference image, Veo often needs an **8s** clip; this repo trims to **5s** with `ffmpeg` when `SAMPLE_VIDEO_DURATION=5` (default).

If you skip the file, the script uses the **text “avatar bible”** in `src/sample-ai-video.ts` only (still 5s when the API allows).
