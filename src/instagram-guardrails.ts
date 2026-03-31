/**
 * Central guardrails for Instagram-bound text and image prompts (Late / Meta).
 * Prevents recurring issues: Markdown in captions, empty grid cells in generated art, etc.
 *
 * Env:
 * - `INSTAGRAM_STRICT_GUARDRAILS=1` — throw if text still looks like Markdown after sanitize (CI / debugging).
 *
 * Wiring: `sanitizeInstagramUserText` on all publish captions + reel first comment; brief loader warns on
 * `**` inside `SUGGESTED_CAPTION`; `appendImagePromptGridGuard` on Gemini image prompts that mention grids.
 */
import { stripMarkdownForInstagram } from "./prompt-sanitize";
import { logger } from "./utils/logger";

function instagramStrictMode(): boolean {
  const v = process.env.INSTAGRAM_STRICT_GUARDRAILS?.trim().toLowerCase();
  return v === "1" || v === "true" || v === "yes";
}

/** True if string still looks like Markdown after a naive check (before strip). */
export function textLooksLikeMarkdown(s: string): boolean {
  if (!s.trim()) return false;
  if (/\*\*[^*]+\*\*/.test(s)) return true;
  if (/__[^_]+__/.test(s)) return true;
  if (/(?<!\*)\*(?!\s)[^*\n]{1,80}\*(?!\*)/.test(s)) return true;
  return false;
}

/**
 * Strip Markdown for Instagram; log when input had markup; optionally throw if strip failed.
 */
export function sanitizeInstagramUserText(raw: string, context: string): string {
  const inputHadMarkup = textLooksLikeMarkdown(raw);
  const out = stripMarkdownForInstagram(raw);
  if (inputHadMarkup) {
    logger.warn("[guardrails] Removed Markdown-style markup from Instagram-bound text", {
      context,
    });
  }
  if (instagramStrictMode() && textLooksLikeMarkdown(out)) {
    throw new Error(
      `[guardrails] ${context}: text still contains Markdown-like patterns after sanitize`
    );
  }
  return out;
}

/** Warn when a carousel brief will feed SUGGESTED_CAPTION with ** or __ (we strip at publish, but briefs should stay plain). */
export function warnIfCarouselBriefContainsMarkdown(briefText: string): void {
  const cap = extractSuggestedCaptionSection(briefText);
  if (cap && textLooksLikeMarkdown(cap)) {
    logger.warn(
      "[guardrails] CAROUSEL_BRIEF_FILE SUGGESTED_CAPTION contains ** or * / __ markup. Use plain text in briefs; markup is stripped at publish.",
      { preview: cap.slice(0, 120) }
    );
  }
}

function extractSuggestedCaptionSection(s: string): string | null {
  const m = s.match(/SUGGESTED_CAPTION:\s*([\s\S]*?)(?=^\s*SUGGESTED_HASHTAGS:)/im);
  if (m?.[1]) return m[1].trim();
  const tail = s.match(/SUGGESTED_CAPTION:\s*([\s\S]+)/im);
  return tail?.[1]?.trim() ?? null;
}

const GRID_GUARD_TAIL =
  "\n\nINSTAGRAM LAYOUT GUARDRAIL: If this frame uses a grid, matrix, or table of cells, every cell must display a full text label — no empty cells, no cells with only a bullet dot or ornament.";

/** Appended to every **carousel** Gemini prompt — fights vertically centered sparse layouts. */
const CAROUSEL_DENSITY_TAIL =
  "\n\nCAROUSEL DENSITY GUARDRAIL (mandatory): **Top-anchored poster layout** — do **not** place the main cards/pills in the **vertical center** of the canvas with empty paper above and below. **Anchor** content **under the title**; **small** vertical gaps between rows. **Stretch** multi-column cards to **equal height**; **synchronize rows** across columns (same row count / aligned tiers). **Column header bars** must be **height-tight** to the title text — **no** huge empty colored band under a one-line heading. **Forbidden:** pre-drawn **stacks of empty pill slots** (many blank horizontal strips). **Forbidden:** **vertical or 90°-rotated** text on the **left/right margin** (garbles/mirrors) — keywords = **horizontal** text in small pills only. **Outer margin** ≤3–5% per edge.";

/**
 * Append a short reminder when the prompt talks about grids (reduces empty tiles from image models).
 */
export function appendImagePromptGridGuard(imagePrompt: string): string {
  const p = imagePrompt.trim();
  if (!p) return p;
  if (p.includes("INSTAGRAM LAYOUT GUARDRAIL:")) return p;
  const gridish =
    /\b(grid|matrix|table|2\s*[×x]\s*3|3\s*[×x]\s*3|rows?\b|columns?\b|cells?\b|multi-?cell)\b/i.test(
      p
    );
  return gridish ? `${p}${GRID_GUARD_TAIL}` : p;
}

/** Extra density instructions for carousel frames only (see `CAROUSEL_DENSITY_TAIL`). */
export function appendCarouselDensityGuard(imagePrompt: string): string {
  const p = imagePrompt.trim();
  if (!p || p.includes("CAROUSEL DENSITY GUARDRAIL")) return p;
  return `${p}${CAROUSEL_DENSITY_TAIL}`;
}

/** Reels only — image models love empty grid “templates”; forbid wireframe matrices. */
const REEL_ANTI_WIREFRAME_TAIL =
  "\n\nREEL WIREFRAME BAN (mandatory): Do **not** output a large matrix of **empty** rounded rectangles or blank “cells”. **No** 4×12 / N×M sparse box templates. **No** rows of **empty pill slots** (e.g. 12 strips with 3 filled). **No** vertically rotated / sideways labels on the frame edge. **No** oversized header panels with mostly empty interior. Only **filled** shapes; **equal-height** synchronized columns; **horizontal** text only. Two columns = **paired rows** or **two vertical lists**, not a hollow grid.";

/** Append on every Reel Gemini frame (`generateImage` path in `index.ts`). */
export function appendReelAntiWireframeGuard(imagePrompt: string): string {
  const p = imagePrompt.trim();
  if (!p || p.includes("REEL WIREFRAME BAN")) return p;
  return `${p}${REEL_ANTI_WIREFRAME_TAIL}`;
}
