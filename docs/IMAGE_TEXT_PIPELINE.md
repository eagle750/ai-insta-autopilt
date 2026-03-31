# On-image text: what we verify today

## Before Gemini (yes — in this repo)

1. **`reviewSlotPlanCopy`** — spelling/clarity for hook, topic, angle.
2. **`reviewCarouselImagePack`** (or per-slide `proofreadGeminiImagePrompt` fallback) — fixes on-canvas strings in **image prompts**, plus rules:
   - no `#` + hex leaking as visible labels
   - denser layouts (≥85% frame guidance)
   - no literal **"ZOOM:"** headlines unless the brief requires it
3. **`stripHexColorCodesFromPrompt`** — deterministic pass on prompts **before** the Gemini API call (stops garbage like `#6BB70` that came from art-direction hex).
4. **`generateImage` suffix** — reminds the model not to paint hash-hex as visible text.

## After Gemini (not automatic yet)

We do **not** currently OCR or vision-check the **exported PNG** before publish. If you want that next step, it would be an optional flag (e.g. send each image to a vision model: “list all visible text; flag `#` or empty slides”) and optionally block publish.
