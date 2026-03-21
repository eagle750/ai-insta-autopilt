/**
 * Gemini native image generation (@google/genai — required for image modalities).
 * Docs: https://ai.google.dev/gemini-api/docs/image-generation
 *
 * Note: `@google/generative-ai` does not support this image flow; use `@google/genai`.
 */
import { GoogleGenAI } from "@google/genai";
import fs from "fs/promises";
import path from "path";
import { finalizeSquareFeedImage } from "./instagram-image-finalize";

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

export type GeminiImageAspect = "1:1" | "9:16";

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

function imagePromptSuffix(): string {
  return `

---
OUTPUT (non-negotiable):
- Native high resolution for the requested aspect ratio; maximum detail tier available.
- **Containment:** Every line of text must fit **entirely inside** its card, panel, or box with generous inner padding (min ~36px from edges). **No overflow** into adjacent columns or off-canvas. Use short bullet phrases or smaller body type so nothing crosses boundaries.
- Typography: perfectly spelled English (e.g. "framework", "abstraction"), pixel-crisp sans-serif; on light backgrounds use dark text; on dark backgrounds high contrast; no muddy outer glow on small text.
- Visual tier: premium Instagram tech explainer — multi-panel when needed; thin strokes, flat vector icons; smooth gradients without banding; zero JPEG mosquito noise.
- For light editorial layouts: **do not** add a top category pill ("TECH NEWS", etc.); lead with the main headline only unless the prompt above explicitly asks for a pill.
- No misspellings in any label, heading, or body line.`;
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

  const fullPrompt = `${prompt.trim()}${imagePromptSuffix()}`;

  const response = await ai.models.generateContent({
    model: modelId(),
    contents: fullPrompt,
    config: {
      responseModalities: ["TEXT", "IMAGE"],
      temperature: 0.35,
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
