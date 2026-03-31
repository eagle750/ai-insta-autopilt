/**
 * Gemini native image generation (@google/genai — required for image modalities).
 * Docs: https://ai.google.dev/gemini-api/docs/image-generation
 *
 * Note: `@google/generative-ai` does not support this image flow; use `@google/genai`.
 */
import { GoogleGenAI } from "@google/genai";
import fs from "fs/promises";
import path from "path";
import { FEED_IMAGE_DENSITY } from "../config";
import { finalizeSquareFeedImage } from "./instagram-image-finalize";
import { stripHexColorCodesFromPrompt } from "../prompt-sanitize";

const DEFAULT_MODEL = "gemini-2.5-flash-image";

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not set (get one at https://aistudio.google.com/apikey)");
  }
  return new GoogleGenAI({ apiKey });
}

function modelId(): string {
  return process.env.GEMINI_IMAGE_MODEL?.trim() || DEFAULT_MODEL;
}

export type GeminiImageAspect = "1:1" | "3:4" | "9:16";

/** Single-image feed slot: square (default) or full vertical 9:16 (1080×1920 after finalize). */
export type SingleFeedImageAspect = "1:1" | "9:16";

/**
 * Env: `GEMINI_SINGLE_ASPECT=9:16` (aliases: `vertical`, `portrait`, `916`) for one tall feed graphic.
 * Default `1:1` square.
 */
export function resolveSingleFeedImageAspect(): SingleFeedImageAspect {
  const raw =
    process.env.GEMINI_SINGLE_ASPECT?.trim() ||
    process.env.SINGLE_IMAGE_ASPECT?.trim() ||
    "";
  const v = raw.toLowerCase();
  if (
    v === "9:16" ||
    v === "916" ||
    v === "vertical" ||
    v === "portrait" ||
    v === "reel"
  ) {
    return "9:16";
  }
  return "1:1";
}

/**
 * Carousel swipe frames: default **1:1** (finalize 1080×1080). Set **`GEMINI_CAROUSEL_ASPECT=9:16`**
 * for tall portrait frames (finalize 1080×1920). Aliases: `vertical`, `portrait`, `916`, `reel`.
 */
export function resolveCarouselFeedAspect(): GeminiImageAspect {
  const raw = process.env.GEMINI_CAROUSEL_ASPECT?.trim() || "";
  const v = raw.toLowerCase();
  if (
    v === "9:16" ||
    v === "916" ||
    v === "vertical" ||
    v === "portrait" ||
    v === "reel"
  ) {
    return "9:16";
  }
  return "1:1";
}

export interface GeneratedImage {
  buffer: Buffer;
  /** From API when present; use for correct R2 Content-Type */
  mimeType: string;
}

/** Override with GEMINI_IMAGE_SIZE=1K|2K|4K (default 4K — then we Lanczos-downscale to 1080 for crisp IG). */
export function resolveGeminiImageSize(): "1K" | "2K" | "4K" {
  const raw = process.env.GEMINI_IMAGE_SIZE?.trim().toUpperCase();
  if (raw === "1K" || raw === "2K" || raw === "4K") return raw;
  return "4K";
}

/** Align Gemini pixels with `VISUAL_THEME` / default bento editorial (matches user reference saves). */
function geminiThemeDirective(): string {
  const raw = process.env.VISUAL_THEME?.trim().toLowerCase() || "";
  const t = raw || "bento_editorial";
  if (t === "blueprint_grid" || t === "blueprint") {
    return "\n- **Visual system:** Engineering blueprint — faint grid paper, **serif headline**, orange + steel-blue accents, white cards. No dark void.";
  }
  if (t === "light" || t === "editorial_minimal" || t === "minimal") {
    return "\n- **Visual system:** Minimal **white cards**, soft shadows, indigo / coral / teal accents only — not multicolor bento blocks.";
  }
  if (
    t === "comparison_white_cards" ||
    t === "comparison_columns" ||
    t === "triple_column_cards" ||
    t === "routing_architecture" ||
    t === "white_column_compare"
  ) {
    return "\n- **Visual system:** **Cool light-gray gradient** background; **three equal white rounded columns** (soft shadow) **from just below the title to just above the footer** — **not** a short centered row. **Stretch** columns to **equal height**; **aligned rows** across columns. **Compact** column headers (no huge empty band under the title). **indigo / coral / teal** on headers; **dense bullets**; optional **right rail** = **horizontal** keyword pills stacked — **no** vertical-rotated edge text. **sans-serif**. **No** empty pill-slot templates, **no** vertically centered card cluster.";
  }
  return "\n- **Visual system (mandatory):** **Magazine bento** — **warm cream paper**, **large serif main headline**, **each section a different soft saturated panel** (sage green, butter yellow, lavender, peach, powder blue, terracotta — use several). **No** generic purple-blue gradient mush, **no** all-white sparse UI mock. **Tables:** **dark navy or violet header row** + zebra rows + gridlines like a SaaS comparison sheet.";
}

function imageTemperature(): number {
  const raw = process.env.GEMINI_IMAGE_TEMPERATURE?.trim();
  if (raw === "") return 0.2;
  const n = Number(raw);
  if (Number.isFinite(n) && n >= 0 && n <= 1) return n;
  return 0.2;
}

function imagePromptSuffix(): string {
  const fillMin = Math.round(FEED_IMAGE_DENSITY.geminiSuffixMin * 100);
  return `

---
OUTPUT (non-negotiable):
- Native high resolution for the requested aspect ratio; maximum detail tier available.
- **Use the whole canvas:** **≥${fillMin}%** of the image area must be **filled** with panels, text blocks, dividers, tables, chips, or diagrams — **not** a small graphic on empty background. **Outer margin:** keep **≤3–5%** of frame width/height as bare background at each edge — **not** 10–15% museum margins.
- **REJECT this failure mode:** A small cluster of cards or pills **vertically centered** in the frame with **large empty bands** above and below — **never** do that. **Top-anchor** the layout: title/header at the top, then **stack** panels downward with **small** vertical gaps (like a tight UI mock), ending with footer/handle **near the bottom edge**.
- **Forbidden:** empty top or bottom **quarter**, single floating card, “minimalist” void. Stack **full-width horizontal bands** top-to-bottom until the frame feels **crowded but legible**. For **9:16 portrait**, fill the **full column** — no empty top or bottom **fifth**.
- **Containment:** Every line of text must fit **entirely inside** its card, panel, or box with **adequate** inner padding (enough to read — **do not** inflate padding so the card looks empty). **No overflow** into adjacent columns or off-canvas. Multi-column layouts: **equal-height** columns **stretched** to the same bottom — **no** short cards with white deserts underneath inside the column. **Synchronize** rows across columns (same number of content tiers per column where the brief implies a table).
- **Text orientation:** **All** labels must be **horizontal** (left-to-right). **Forbidden:** vertical text, 90°-rotated words on side rails, mirrored/backwards text — these **always render wrong** in image models.
- **No empty slot UIs:** **Forbidden:** a **pre-drawn** strip of many horizontal pill outlines with only a few containing words — only draw **as many** pills as you have **lines of content**.
- **Tight section headers:** Colored title bars must be **short** — height matches the heading; **not** a giant tinted rectangle with one line of text and empty space filling the rest.
- Typography: perfectly spelled English (e.g. "framework", "abstraction", "teammate", "beginner", "compounds", "dependency", "once", "machine"), pixel-crisp sans-serif; on light backgrounds use dark text; on dark backgrounds high contrast; no muddy outer glow on small text.
- Visual tier: premium Instagram tech explainer — multi-panel when needed; thin strokes, flat vector icons; smooth gradients without banding; zero JPEG mosquito noise.
- Default brand look is **light editorial** (warm off-white, white cards, indigo/coral/teal accents). Do **not** switch to dark neon unless the prompt explicitly says dark mode.
- For light layouts: **do not** add a top category pill ("TECH NEWS", etc.); lead with the main headline only unless the prompt above explicitly asks for a pill.
- No misspellings in any label, heading, or body line.
- **Never render** a hash sign plus hex digits (e.g. color codes) as visible text on the graphic — viewers should only see **words**, not #RGB tokens.

---
TEXT FIDELITY (image models often garble type — follow strictly):
- **Short lines only on canvas:** target ≤7 words and ≤48 characters per line (titles may be one line slightly longer). Break long ideas into **multiple** short lines — never one dense paragraph block.
- **One title per panel.** Do **not** blend or merge two section headings into one line. Keep **distinct** wording between adjacent panels (never combine a "when you…" title with a "day one…" title).
- **Left-align** body copy inside each card; consistent vertical rhythm between lines; do not curve text along paths.
- If the prompt ends with a numbered **VERBATIM_COPY_LIST**, treat those quoted strings as the **exact** spellings to paint — copy letter-for-letter including spaces and punctuation.${geminiThemeDirective()}`;
}

function sniffMime(buf: Buffer): string {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return "image/png";
  }
  if (buf.length >= 6 && buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46) {
    return "image/gif";
  }
  return "image/png";
}

/**
 * Generate one image from a text prompt. Uses IMAGE + TEXT modalities.
 */
export async function generateImage(
  prompt: string,
  options?: { aspectRatio?: GeminiImageAspect; imageSize?: "1K" | "2K" | "4K" }
): Promise<GeneratedImage> {
  const ai = getClient();
  const aspectRatio = options?.aspectRatio ?? "1:1";
  const imageSize = options?.imageSize ?? resolveGeminiImageSize();

  const fullPrompt = `${stripHexColorCodesFromPrompt(prompt.trim())}${imagePromptSuffix()}`;

  const response = await ai.models.generateContent({
    model: modelId(),
    contents: fullPrompt,
    config: {
      responseModalities: ["TEXT", "IMAGE"],
      temperature: imageTemperature(),
      imageConfig: {
        aspectRatio,
        imageSize,
      },
    },
  });

  const parts = response.candidates?.[0]?.content?.parts;
  if (parts) {
    for (const part of parts) {
      const id = part.inlineData;
      const data = id?.data;
      if (data) {
        const buffer = Buffer.from(data, "base64");
        const mimeType = id.mimeType?.trim() || sniffMime(buffer);
        return { buffer, mimeType };
      }
    }
  }

  const merged = response.data;
  if (merged) {
    const buffer = Buffer.from(merged, "base64");
    return { buffer, mimeType: sniffMime(buffer) };
  }

  const fb = response.promptFeedback;
  throw new Error(
    `No image in Gemini response (model=${modelId()}). ${fb ? JSON.stringify(fb) : "No candidates"}`
  );
}

export async function previewAIImage(prompt: string): Promise<string> {
  const { buffer: raw } = await generateImage(prompt, { aspectRatio: "1:1" });
  const buffer = await finalizeSquareFeedImage(raw);
  const outputPath = path.join(process.cwd(), "preview", `ai-${Date.now()}.png`);
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, buffer);
  // eslint-disable-next-line no-console
  console.log("Preview saved:", outputPath);
  return outputPath;
}

export function isGeminiImageConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}
