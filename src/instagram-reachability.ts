/**
 * Pre-publish spelling/grammar + hashtag tuning for Instagram discoverability.
 */
import Anthropic from "@anthropic-ai/sdk";
import { AGENT_CONFIG } from "./config";
import { sanitizeInstagramUserText } from "./instagram-guardrails";
import { loadEnv } from "./load-env";
import { logger } from "./utils/logger";

loadEnv();

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });

export function skipReachabilityPass(): boolean {
  const v = process.env.SKIP_INSTAGRAM_REACHABILITY?.trim().toLowerCase();
  return v === "1" || v === "true" || v === "yes";
}

function extractJson(text: string): string {
  const firstBrace = text.indexOf("{");
  const lastBrace = text.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1) return text.trim();
  return text.slice(firstBrace, lastBrace + 1);
}

/** Dedupe, enforce # prefix, cap count, single space join (ASCII tag bodies for API safety). */
export function normalizeHashtagLine(raw: string, max: number): string {
  const parts = raw.split(/\s+/).filter(Boolean);
  const seen = new Set<string>();
  const out: string[] = [];
  for (let p of parts) {
    const body = p.replace(/^#+/, "").replace(/[^\w]/g, "");
    if (body.length < 2) continue;
    const tag = `#${body}`;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(tag);
    if (out.length >= max) break;
  }
  return out.join(" ");
}

/** Proofread + hashtag pass, then Markdown strip; returns caption block for publish (caption + blank line + hashtags). */
export async function finalizeFeedCaptionBlock(
  captionRaw: string,
  hashtagsRaw: string,
  topic: string,
  context: string
): Promise<string> {
  const r = await proofreadAndEnrichPublishCopy({
    caption: captionRaw.trim(),
    hashtags: hashtagsRaw.trim(),
    topic,
    context,
  });
  const cap = sanitizeInstagramUserText(r.caption, `${context}.caption`);
  const tags = sanitizeInstagramUserText(r.hashtags, `${context}.hashtags`);
  return [cap, tags].filter(Boolean).join("\n\n").trim();
}

/**
 * Proofread caption + hashtag line for spelling/grammar; enrich hashtags for reach (topic-fit, mix broad + niche).
 */
export async function proofreadAndEnrichPublishCopy(input: {
  caption: string;
  hashtags: string;
  topic?: string;
  /** e.g. feed.carousel, feed.reel */
  context: string;
}): Promise<{ caption: string; hashtags: string }> {
  const max = AGENT_CONFIG.hashtags.maxPerPost;
  if (skipReachabilityPass()) {
    return {
      caption: input.caption.trim(),
      hashtags: normalizeHashtagLine(input.hashtags.trim(), max),
    };
  }
  if (!process.env.ANTHROPIC_API_KEY?.trim()) {
    return {
      caption: input.caption.trim(),
      hashtags: normalizeHashtagLine(input.hashtags.trim(), max),
    };
  }
  const core = AGENT_CONFIG.hashtags.core.join(" ");
  const niche = AGENT_CONFIG.hashtags.niche.join(" ");
  const growth = AGENT_CONFIG.hashtags.growth.join(" ");

  try {
    const response = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1200,
      messages: [
        {
          role: "user",
          content: `You are a senior copy editor and Instagram growth editor for a tech education account.

ACCOUNT CONTEXT:
- Name: ${AGENT_CONFIG.accountName}
- Handle: ${AGENT_CONFIG.handle}
- Niche: ${AGENT_CONFIG.niche}
- Audience: ${AGENT_CONFIG.targetAudience}

TOPIC HINT (optional): ${input.topic?.trim() || "general tech"}

INPUT CAPTION (may have line breaks — preserve paragraph breaks):
---
${input.caption.trim()}
---

INPUT HASHTAG LINE (space-separated, may be empty or partial):
---
${input.hashtags.trim()}
---

TASK:
1) **Caption:** Fix spelling, grammar, and punctuation in US English. Keep meaning, tone, and line breaks. Do not add hashtags inside the caption. Do not use Markdown (** or *). Keep under ~2200 characters if already close; trim redundant filler only if needed.
2) **Hashtags:** Produce ONE string of **up to ${max}** hashtags, space-separated, each starting with #. Rules:
   - Include a **smart mix**: 3–6 high-reach broad tags (#tech #coding #ai when relevant), several **topic-specific** tags from the caption/topic, and 2–4 **discovery** style tags where natural (#techtips #developer #softwareengineer #learnonthegram — only if they fit).
   - Prefer tags from these pools when they match the post (do not force all): CORE: ${core} · NICHE: ${niche} · GROWTH: ${growth}
   - No duplicate tags (case-insensitive). No broken tags with spaces inside. No offensive or misleading tags.
   - If input already has good tags, keep the best ones and improve spelling (e.g. #machinelerning → #machinelearning).

Output ONLY JSON:
{ "caption": "...", "hashtags": "#tag1 #tag2 ..." }`,
        },
      ],
    });

    const text = response.content[0]?.type === "text" ? response.content[0].text : "";
    const cleaned = extractJson(text).replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    const parsed = JSON.parse(cleaned) as { caption?: string; hashtags?: string };

    let caption =
      typeof parsed.caption === "string" && parsed.caption.trim()
        ? parsed.caption.trim()
        : input.caption.trim();
    let hashtags =
      typeof parsed.hashtags === "string" && parsed.hashtags.trim()
        ? parsed.hashtags.trim()
        : input.hashtags.trim();

    hashtags = normalizeHashtagLine(hashtags, max);

    logger.info("[reachability] Caption + hashtags proofread/enriched", {
      context: input.context,
      hashtagCount: hashtags.split(/\s+/).filter(Boolean).length,
    });

    return { caption, hashtags };
  } catch (e) {
    logger.warn("[reachability] Pass failed; using original copy", {
      context: input.context,
      message: String((e as Error)?.message ?? e),
    });
    return {
      caption: input.caption.trim(),
      hashtags: normalizeHashtagLine(input.hashtags.trim(), max),
    };
  }
}

/**
 * Reel: first comment is usually hashtag-only; still spell-check caption and normalize hashtag comment.
 */
export async function proofreadReelPublishCopy(input: {
  caption: string;
  firstComment: string;
  topic?: string;
}): Promise<{ caption: string; firstComment: string }> {
  const out = await proofreadAndEnrichPublishCopy({
    caption: input.caption,
    hashtags: input.firstComment,
    topic: input.topic,
    context: "feed.reel",
  });
  return { caption: out.caption, firstComment: out.hashtags };
}
