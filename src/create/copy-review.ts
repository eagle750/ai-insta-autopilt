/**
 * Pre-publish copy review: spelling, grammar, and tight on-image text before Gemini renders pixels.
 */
import Anthropic from "@anthropic-ai/sdk";
import { loadEnv } from "../load-env";
import { stripHexColorCodesFromPrompt } from "../prompt-sanitize";
import { sanitizeInstagramUserText } from "../instagram-guardrails";
import type { SlotPlan } from "./content-planner";
import type {
  CarouselImagePack,
  InfographicImagePack,
} from "./image-prompt-writer";
import { analyzeImagePrompt, logPromptQc } from "./image-prompt-qc";

loadEnv();

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });

function extractJson(text: string): string {
  const firstBrace = text.indexOf("{");
  const lastBrace = text.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1) return text.trim();
  return text.slice(firstBrace, lastBrace + 1);
}

export function skipCopyReview(): boolean {
  const v = process.env.SKIP_COPY_REVIEW?.trim().toLowerCase();
  return v === "1" || v === "true" || v === "yes";
}

/** Remove accidental hex/color tokens from lines that Gemini might otherwise paint as labels. */
function stripHexLikeTokens(s: string): string {
  return s
    .replace(/#[0-9A-Fa-f]{3,8}\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/** Collapse consecutive duplicate words (e.g. "work work" → "work"). Case-insensitive. */
export function collapseConsecutiveDuplicateWords(s: string): string {
  const parts = s.trim().split(/\s+/);
  if (parts.length === 0) return "";
  const out: string[] = [parts[0]!];
  for (let i = 1; i < parts.length; i++) {
    const w = parts[i]!;
    const prev = out[out.length - 1]!;
    if (w.toLowerCase() === prev.toLowerCase()) continue;
    out.push(w);
  }
  return out.join(" ");
}

/** Deterministic cleanup after Claude + before Gemini (stories). */
export function finalizeStoryGraphicLines(
  headline: string,
  subline: string
): { headline: string; subline: string } {
  return {
    headline: collapseConsecutiveDuplicateWords(stripHexLikeTokens(headline)),
    subline: collapseConsecutiveDuplicateWords(stripHexLikeTokens(subline)),
  };
}

/**
 * Fix hook / topic / angle after planning (feeds all downstream prompts).
 */
export async function reviewSlotPlanCopy(plan: SlotPlan): Promise<SlotPlan> {
  const response = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 900,
    messages: [
      {
        role: "user",
        content: `You are a senior copy editor for a tech Instagram account. Fix spelling, grammar, and clarity in US English. Preserve intent and energy; remove awkward or nonsensical phrases.

INPUT (JSON):
${JSON.stringify({
          type: plan.type,
          topic: plan.topic,
          hook: plan.hook,
          angle: plan.angle,
          category: plan.category,
        })}

RULES:
- "hook": max ~18 words, scannable, **sentence case or title case** — avoid SHOUTY ALL CAPS unless it's a known acronym. Fix subject–verb agreement.
- "topic": one clear phrase, max ~28 words, no run-on gibberish.
- "angle": max ~40 words, concrete.
- Fix typos (e.g. nationwide, stranded, breathalyzer). Do not invent fake news; if the topic is vague, make it grammatically correct and neutral.

Output ONLY JSON:
{ "topic": "...", "hook": "...", "angle": "..." }`,
      },
    ],
  });

  const text = response.content[0]?.type === "text" ? response.content[0].text : "";
  const cleaned = extractJson(text).replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
  const parsed = JSON.parse(cleaned) as { topic?: string; hook?: string; angle?: string };

  return {
    ...plan,
    topic: typeof parsed.topic === "string" && parsed.topic.trim() ? parsed.topic.trim() : plan.topic,
    hook: typeof parsed.hook === "string" && parsed.hook.trim() ? parsed.hook.trim() : plan.hook,
    angle: typeof parsed.angle === "string" && parsed.angle.trim() ? parsed.angle.trim() : plan.angle,
  };
}

export type StorySelfContainedCopy = {
  headline: string;
  /** Dense context — who/what/why (longer for Story density) */
  lead: string;
  /** Five distinct facts or implications (Story cheatsheet feel) */
  bullets: [string, string, string, string, string];
  /** 4 short keyword chips, pipe-separated (e.g. "Agents | GPUs | Open models | Enterprise") */
  ribbon: string;
  /** What the reader should remember or do */
  takeaway: string;
};

function polishLine(s: string): string {
  return collapseConsecutiveDuplicateWords(stripHexLikeTokens(s.trim()));
}

export function finalizeStorySelfContainedCopy(
  raw: Partial<StorySelfContainedCopy> & { hook?: string; topic?: string; angle?: string }
): StorySelfContainedCopy {
  const nz = (s: string | undefined, max: number, d: string) => {
    const p = polishLine((s ?? "").slice(0, max));
    return p || d;
  };

  const bulletsIn = Array.isArray(raw.bullets) ? raw.bullets : [];
  const bulletDefaults = [
    "Why it matters for builders and product teams",
    "What to validate before you change your roadmap",
    "How vendors and open ecosystems are positioning",
    "Where latency, cost, and safety still bite",
    "What we decode next on the grid",
  ] as const;

  const bullets = [0, 1, 2, 3, 4].map((i) =>
    nz(bulletsIn[i], 220, bulletDefaults[i]!)
  ) as [string, string, string, string, string];

  return {
    headline: nz(raw.headline ?? raw.hook, 200, "Tech update"),
    lead: nz(raw.lead ?? raw.topic, 720, "Stay tuned for the full breakdown."),
    bullets,
    ribbon: nz(raw.ribbon, 140, ""),
    takeaway: nz(raw.takeaway ?? raw.angle, 280, "Follow for daily tech explainers."),
  };
}

/**
 * One static Story image with enough detail to stand alone (no “empty” teaser).
 */
export async function storySelfContainedCopy(plan: {
  hook: string;
  topic: string;
  angle: string;
}): Promise<StorySelfContainedCopy> {
  const response = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 1400,
    messages: [
      {
        role: "user",
        content: `You write copy for ONE self-contained Instagram Story **static image**. The viewer must understand the full gist without swiping elsewhere or opening the Feed.

SOURCE:
${JSON.stringify({ hook: plan.hook, topic: plan.topic, angle: plan.angle }, null, 0)}

Output ONLY JSON with this exact shape:
{
  "headline": "≤14 words, clear news-style title",
  "lead": "4–6 sentences, ≤120 words: what happened, who moved, why builders/enterprises care, what shifts next — concrete, no filler",
  "bullets": [ "≤22 words, distinct", "≤22 words", "≤22 words", "≤22 words", "≤22 words" ],
  "ribbon": "Exactly 4 short labels separated by ' | ' (2–4 words each, no hashtags) — stack, audience, risk, or trend chips",
  "takeaway": "≤28 words: what to remember, verify, or do next"
}

RULES:
- **Self-contained + DENSE:** Pack maximum signal; this renders as one full-screen Story graphic. No "click profile" teasers.
- Ground everything in SOURCE; do not invent fake dates, dollar amounts, or company actions. If specifics are unknown, use careful general language.
- **Proofread like print:** perfect spelling, grammar, and punctuation. **Never** the same word twice in a row. **Never** hex codes, #RGB, or #hashtags in any field.
- All **five** bullets must differ from each other and from the headline (mechanism, risk, audience, stack, policy, timeline, etc.).
- US English.`,
      },
    ],
  });

  const text = response.content[0]?.type === "text" ? response.content[0].text : "";
  const cleaned = extractJson(text).replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
  let parsed: {
    headline?: string;
    lead?: string;
    bullets?: string[];
    ribbon?: string;
    takeaway?: string;
  };
  try {
    parsed = JSON.parse(cleaned) as typeof parsed;
  } catch {
    parsed = {};
  }

  const bullets = Array.isArray(parsed.bullets) ? parsed.bullets.map((x) => String(x)) : [];
  return finalizeStorySelfContainedCopy({
    headline: parsed.headline,
    lead: parsed.lead,
    ribbon: typeof parsed.ribbon === "string" ? parsed.ribbon : undefined,
    takeaway: parsed.takeaway,
    bullets: [bullets[0], bullets[1], bullets[2], bullets[3], bullets[4]],
    hook: plan.hook,
    topic: plan.topic,
    angle: plan.angle,
  });
}

/**
 * Proofread a full Gemini image prompt — fixes quoted on-canvas strings; keep layout instructions intact.
 */
export async function proofreadGeminiImagePrompt(imagePrompt: string): Promise<string> {
  if (!imagePrompt.trim()) return imagePrompt;

  const preIssues = analyzeImagePrompt(imagePrompt);
  logPromptQc("proofreadGeminiImagePrompt.pre", preIssues);

  const scanBlock =
    preIssues.length > 0
      ? `

AUTOMATED_SCAN (must address in your corrected prompt — rephrase layout instructions to avoid these failures):
${preIssues.map((i) => `- [${i.code}] ${i.detail}`).join("\n")}
`
      : "";

  const response = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 8192,
    messages: [
      {
        role: "user",
        content: `You are copy-editing an AI image generation prompt for an Instagram tech graphic. The prompt contains instructions plus exact strings that must appear on the image.

TASK:
1) Fix spelling and grammar in every phrase that would appear as visible on-canvas text. Watch common garbles: teammate, beginner, compounds, dependency, once, machine, merge, month, generalization, augmentation, diagnosis, debugging, erodes.
2) **Typos & stutters:** Remove **duplicate consecutive words** in titles or labels (e.g. "OUT OUT" → "OUT"; "IN IN" → "IN"). Fix **"garage in"** → **"garbage in"** when used in the GIGO (garbage-in garbage-out) sense.
3) Shorten on-canvas lines where possible: target ≤7 words and ≤48 characters per line (split one long bullet into two short lines). Diffusion image generators cannot render accurate paragraphs.
4) Make each section title unique — separate any panels that could be visually merged (e.g. use "TIMELINE: FIRST MONTH" vs "IF YOU SKIP REVIEW" not two similar "when/from" titles side by side).
5) Keep layout/color instructions; do not add new factual claims. Remove any "#" + hex digit sequences from on-canvas phrases; use color names in prose only. Prefer instructions that avoid **empty grid cells**, **vertical rotated edge text**, and **pre-drawn blank pill rows** — rephrase if the original invited those failures.
6) At the very end of the returned imagePrompt, append:

VERBATIM_COPY_LIST_FOR_RENDERER:
1) "exact string"
2) "exact string"
…
(one numbered quoted line per distinct headline or bullet the image must show)
${scanBlock}
ORIGINAL PROMPT:
---
${imagePrompt.slice(0, 12000)}
---

Output ONLY valid JSON:
{ "imagePrompt": "full corrected prompt as a single string" }`,
      },
    ],
  });

  const text = response.content[0]?.type === "text" ? response.content[0].text : "";
  const cleaned = extractJson(text).replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
  try {
    const parsed = JSON.parse(cleaned) as { imagePrompt?: string };
    if (typeof parsed.imagePrompt === "string" && parsed.imagePrompt.trim().length > 50) {
      const fixed = parsed.imagePrompt.trim();
      const postIssues = analyzeImagePrompt(fixed);
      logPromptQc("proofreadGeminiImagePrompt.post", postIssues);
      return fixed;
    }
  } catch {
    /* fall through */
  }
  const postIssues = analyzeImagePrompt(imagePrompt);
  logPromptQc("proofreadGeminiImagePrompt.fallback.post", postIssues);
  return imagePrompt;
}

export async function reviewInfographicPack(pack: InfographicImagePack): Promise<InfographicImagePack> {
  const imagePrompt = stripHexColorCodesFromPrompt(
    await proofreadGeminiImagePrompt(pack.imagePrompt)
  );
  return {
    ...pack,
    imagePrompt,
    caption: sanitizeInstagramUserText(pack.caption, "copyReview.infographic.caption"),
    hashtags: sanitizeInstagramUserText(pack.hashtags, "copyReview.infographic.hashtags"),
  };
}

/** One batched review for all carousel slide prompts (fewer API round-trips). */
export async function reviewCarouselImagePack(pack: CarouselImagePack): Promise<CarouselImagePack> {
  const slides = pack.slides.map((s) => s.imagePrompt);
  const response = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 8192,
    messages: [
      {
        role: "user",
        content: `You are copy-editing AI image prompts for an Instagram carousel. Each item is one slide's full prompt.

TASK: Return a JSON object with key "prompts" — an array of strings, **same length and order** as input. Each string is the full corrected prompt: fix spelling/grammar in all on-canvas text; keep layout and art direction unchanged. Do not introduce Markdown asterisks in any string that will appear as visible text.

EXTRA RULES (apply to every prompt string):
- **No hex on canvas:** Remove or rewrite any "#" + hex digits that could be painted as visible labels. Describe accents as **indigo / coral / teal** in prose only. Never leave stray "#ABC12" fragments.
- **Typos & stutters:** Fix duplicate consecutive words in on-canvas strings (e.g. "OUT OUT"). Fix **garage** → **garbage** in GIGO phrases. Proofread like print — **generalization**, **augmentation**, **misdiagnoses**, **debugging**.
- **Density & clarity:** Prefer **structured layouts** (bands, bento, side rails, chip rows, diagrams) with **one dominant headline** per slide. **Forbid** double-exposure, duplicate stacked titles, or overlapping era labels. Target **~90–98%** canvas coverage — **forbid** large empty margins, **forbid** vertically centered sparse card clusters (layout must be **top-anchored** and **stretch** to fill the frame) unless the brief is explicitly minimal. **Forbid** language that invites **empty pill-slot templates** or **vertical rotated** edge labels — rephrase to horizontal pills / filled rows only.
- **Headlines:** Do **not** use the literal prefix **"ZOOM:"** on visible titles unless the source brief explicitly requires that word (default: use clear section titles only, e.g. "The definition", "How it works").
- **Slide badge:** Keep "Slide X/N" small and muted if the prompt already includes it.
- **Grids / bento (critical for image models):** If the slide is a **2×2, 2×3, or paired-column** layout, the prompt MUST spell out **each cell or row** with: (1) **position** (e.g. top-left, row 2 col 3), (2) **header bar text** on every card that should have one — **same structure for each sibling card** (if one card has a colored title bar, **all** must; no orphan card with only body text). (3) **No duplicate panels** with identical header + body unless the brief intentionally repeats. (4) **No extra column** that clips off the canvas — keep **two or three** main columns max inside safe margins. End with **VERBATIM_COPY_LIST_FOR_RENDERER** listing **every** header and bullet string.

INPUT (${slides.length} prompts):
${JSON.stringify(slides)}

Output ONLY JSON:
{ "prompts": [ "...", ... ] }`,
      },
    ],
  });

  const text = response.content[0]?.type === "text" ? response.content[0].text : "";
  const cleaned = extractJson(text).replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
  try {
    const parsed = JSON.parse(cleaned) as { prompts?: string[] };
    if (
      Array.isArray(parsed.prompts) &&
      parsed.prompts.length === pack.slides.length
    ) {
      const slides = pack.slides.map((s, i) => ({
        ...s,
        imagePrompt: stripHexColorCodesFromPrompt(
          (parsed.prompts![i] ?? s.imagePrompt).trim() || s.imagePrompt
        ),
      }));
      slides.forEach((s, i) => {
        logPromptQc(`reviewCarouselImagePack.slide.${i + 1}`, analyzeImagePrompt(s.imagePrompt));
      });
      return {
        ...pack,
        caption: sanitizeInstagramUserText(pack.caption, "copyReview.carousel.caption"),
        hashtags: sanitizeInstagramUserText(pack.hashtags, "copyReview.carousel.hashtags"),
        slides,
      };
    }
  } catch {
    /* fall through */
  }

  const out = { ...pack, slides: [...pack.slides] };
  for (let i = 0; i < out.slides.length; i++) {
    out.slides[i] = {
      ...out.slides[i]!,
      imagePrompt: stripHexColorCodesFromPrompt(
        await proofreadGeminiImagePrompt(out.slides[i]!.imagePrompt)
      ),
    };
  }
  out.slides.forEach((s, i) => {
    logPromptQc(`reviewCarouselImagePack.fallback.slide.${i + 1}`, analyzeImagePrompt(s.imagePrompt));
  });
  return {
    ...out,
    caption: sanitizeInstagramUserText(out.caption, "copyReview.carousel.caption"),
    hashtags: sanitizeInstagramUserText(out.hashtags, "copyReview.carousel.hashtags"),
  };
}

/** Proofread all Reel frame prompts in one batch (typos + layout QC); fallback = per-frame proofread. */
export async function reviewReelGeminiPrompts(prompts: string[]): Promise<string[]> {
  if (skipCopyReview()) return prompts;
  if (prompts.length === 0) return prompts;

  prompts.forEach((p, i) => {
    logPromptQc(`reviewReelGeminiPrompts.pre.frame.${i + 1}`, analyzeImagePrompt(p));
  });

  const response = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 16384,
    messages: [
      {
        role: "user",
        content: `You copy-edit ${prompts.length} Gemini image prompts for an Instagram **Reel** (vertical 9:16 frames). Each string is one full frame prompt.

RULES (same as single-frame proofread):
- Fix spelling/grammar in all on-canvas text; common fixes: duplicate consecutive words ("OUT OUT" → "OUT"), **garage in** → **garbage in** for GIGO, generalization, augmentation, debugging, erodes, misdiagnosis.
- Short lines ≤7 words where possible; keep layout instructions; no new factual claims.
- Rephrase any instruction that would cause **empty pill-slot strips**, **wireframe grids**, or **vertical rotated edge text** — use horizontal pills and filled rows only.
- Each output string must end with VERBATIM_COPY_LIST_FOR_RENDERER if the input had one — preserve or update it.

INPUT (JSON array of strings, frame order):
${JSON.stringify(prompts)}

Output ONLY JSON:
{ "prompts": [ "...", ... ] }
Must have exactly ${prompts.length} strings.`,
      },
    ],
  });

  const text = response.content[0]?.type === "text" ? response.content[0].text : "";
  const cleaned = extractJson(text).replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
  try {
    const parsed = JSON.parse(cleaned) as { prompts?: string[] };
    if (
      Array.isArray(parsed.prompts) &&
      parsed.prompts.length === prompts.length
    ) {
      parsed.prompts.forEach((p, i) => {
        logPromptQc(`reviewReelGeminiPrompts.post.frame.${i + 1}`, analyzeImagePrompt(p ?? ""));
      });
      return parsed.prompts.map((p, i) => (p?.trim() ? p.trim() : prompts[i]!));
    }
  } catch {
    /* fall through */
  }

  const out: string[] = [];
  for (let i = 0; i < prompts.length; i++) {
    const fixed = await proofreadGeminiImagePrompt(prompts[i] ?? "");
    out.push(fixed);
    logPromptQc(`reviewReelGeminiPrompts.fallback.frame.${i + 1}`, analyzeImagePrompt(fixed));
  }
  return out;
}
