import Anthropic from "@anthropic-ai/sdk";
import { BRAND_VOICE_PROMPT } from "./brand-voice";
import type { ReelFramesInput, ReelSlide, ReelStat } from "../generate/reel-templates";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY!,
});

export interface ReelContent {
  script: string; // 60-second script
  caption: string;
  firstComment: string;
}

export interface ReelVideoPlan extends ReelFramesInput {
  caption: string;
  firstComment: string;
}

function parseSlides(raw: unknown): ReelSlide[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((s) => s && typeof s === "object")
    .map((s) => {
      const o = s as Record<string, unknown>;
      return {
        heading: String(o.heading ?? "Tip"),
        body: String(o.body ?? ""),
        color: typeof o.color === "string" ? o.color : undefined,
      };
    });
}

function parseStats(raw: unknown): ReelStat[] | undefined {
  if (!Array.isArray(raw) || raw.length === 0) return undefined;
  const out: ReelStat[] = raw
    .filter((s) => s && typeof s === "object")
    .slice(0, 3)
    .map((s) => {
      const o = s as Record<string, unknown>;
      return {
        value: String(o.value ?? "—"),
        label: String(o.label ?? ""),
      };
    });
  return out.length > 0 ? out : undefined;
}

function normalizeReelVideoPlan(
  raw: Record<string, unknown>,
  plannedHashtags: string[],
  ctx: { topic: string; hook: string; angle: string }
): ReelVideoPlan {
  const hashtagsFallback = plannedHashtags.join(" ");
  const fc = raw.firstComment ?? raw.hashtags;
  let firstComment: string;
  if (Array.isArray(fc)) {
    firstComment = fc.map(String).join(" ");
  } else if (typeof fc === "string") {
    firstComment = fc;
  } else {
    firstComment = hashtagsFallback;
  }

  let slides = parseSlides(raw.slides);
  if (slides.length < 2) {
    slides = [
      { heading: "The idea", body: String(raw.title ?? ctx.topic).slice(0, 280) },
      { heading: "Why it lands", body: ctx.hook.slice(0, 280) },
      { heading: "Your takeaway", body: ctx.angle.slice(0, 280) },
    ];
  }

  return {
    title: String(raw.title ?? "Tech decoded"),
    subtitle: typeof raw.subtitle === "string" ? raw.subtitle : undefined,
    slides,
    insight: typeof raw.insight === "string" ? raw.insight : undefined,
    stats: parseStats(raw.stats),
    caption: String(raw.caption ?? ""),
    firstComment,
  };
}

/**
 * Structured vertical-reel plan: HTML slide fragments + Instagram caption / hashtag comment.
 */
export async function writeReelVideoPlan(
  topic: string,
  hook: string,
  angle: string,
  category: string,
  hashtags: string[]
): Promise<ReelVideoPlan> {
  const forceTopic = process.env.FORCE_TOPIC?.trim();
  const mandatoryThemeBlock = forceTopic
    ? `MANDATORY THEME (same lane as your feed carousels/singles when used): "${forceTopic}"
Every slide must support this theme. Prefer concrete systems thinking: data flow, retrieval vs model, routing, safety, infra — not vague hype.

`
    : "";

  const architectureBlock =
    category === "ai_architecture"
      ? `This reel is in the **ai_architecture** lane: structure slides like a mini system design story (e.g. "Request in" → "Router" → "Model / tools" → "Guardrails" → "Response out"). Use crisp labels a senior engineer would recognize.

`
      : "";

  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 3200,
    messages: [
      {
        role: "user",
        content: `${BRAND_VOICE_PROMPT}

TASK: Plan a faceless Instagram Reel (vertical 9:16) as ON-SCREEN TEXT SLIDES — no talking-head script.
We will render each slide as a 1080×1920 PNG and stitch into a short MP4.

${mandatoryThemeBlock}${architectureBlock}Topic: "${topic}"
Hook line: "${hook}"
Angle: "${angle}"
Category: ${category}

CONTENT RULES:
- title: scroll-stopping, <= ~12 words
- subtitle: optional, clarifies the promise
- slides: 3–5 items; each has heading (short punchy) + body (1–2 sentences, plain text)
- optional insight: one memorable takeaway line (omit if redundant)
- optional stats: 1–3 items with value + label (e.g. "99.9%" / "uptime") — omit if not factual
- Use slide color hints sometimes: blue | purple | amber | green | red | orange (optional per slide)

CAPTION RULES:
- 2–3 short paragraphs, end with a comment question
- NO hashtags in caption; put hashtags in firstComment only

firstComment: use these hashtags (you may reorder slightly): ${hashtags.join(" ")}

Respond with ONLY valid JSON:
{
  "title": "...",
  "subtitle": "...",
  "slides": [
    { "heading": "...", "body": "...", "color": "blue" }
  ],
  "insight": "optional",
  "stats": [ { "value": "...", "label": "..." } ],
  "caption": "...",
  "firstComment": "#tag1 #tag2 ..."
}`,
      },
    ],
  });

  const text = response.content[0]?.type === "text" ? response.content[0].text : "";
  const cleaned = text.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
  const parsed = JSON.parse(cleaned) as Record<string, unknown>;
  return normalizeReelVideoPlan(parsed, hashtags, { topic, hook, angle });
}

export async function writeReelScript(
  topic: string,
  hook: string,
  angle: string,
  category: string,
  hashtags: string[]
): Promise<ReelContent> {
  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 2200,
    messages: [
      {
        role: "user",
        content: `${BRAND_VOICE_PROMPT}

TASK: Write a short 60-second reel script for a faceless tech account.
Topic: "${topic}"
Intro/Hook: "${hook}"
Angle: "${angle}"
Category: ${category}

SCRIPT RULES:
- Write it as voiceover + on-screen text lines
- Total length should fit ~60 seconds when spoken naturally
- Include 3-5 beats with clear transitions
- End with a CTA to follow the account

CAPTION RULES:
- Caption should be 2-3 short paragraphs
- End with a question for comments
- NO hashtags in caption; hashtags go into first comment

First slide/hook should strongly stop the scroll.

Respond with ONLY valid JSON:
{
  "script": "0-10s: ...\\n10-25s: ...\\n...\\n50-60s: ...",
  "caption": "Caption text without hashtags ...\\n\\nQuestion?",
  "firstComment": "${hashtags.join(" ")}"
}`,
      },
    ],
  });

  const text = response.content[0]?.type === "text" ? response.content[0].text : "";
  const cleaned = text.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
  return JSON.parse(cleaned) as ReelContent;
}

