import Anthropic from "@anthropic-ai/sdk";
import { BRAND_VOICE_PROMPT } from "./brand-voice";
import { AGENT_CONFIG, type ContentType } from "../config";
import type { TrendingTopic } from "../discover/aggregator";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY!,
});

export type TargetEmotion = "curiosity" | "surprise" | "fomo" | "motivation";

export interface BasePlan {
  topic: string;
  category: string;
  angle: string;
  hook: string;
  targetEmotion: TargetEmotion;
  hashtags: string[];
}

export interface InfographicPlan extends BasePlan {
  type: "infographic";
}

export interface ReelPlan extends BasePlan {
  type: "reel_script";
}

export type SlotPlan = InfographicPlan | ReelPlan;

function extractJson(text: string): string {
  const firstBrace = text.indexOf("{");
  const lastBrace = text.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1) return text.trim();
  return text.slice(firstBrace, lastBrace + 1);
}

function hashtagsFromConfig(raw: string[]): string[] {
  const max = AGENT_CONFIG.hashtags.maxPerPost;
  return raw.slice(0, max);
}

export async function planPostForSlot(
  trendingTopics: TrendingTopic[],
  recentlyPostedTopics: string[],
  slotType: ContentType
): Promise<SlotPlan> {
  const forceTopic = process.env.FORCE_TOPIC?.trim();

  const topicsList = trendingTopics
    .slice(0, 15)
    .map(
      (t, i) =>
        `${i + 1}. [${t.source}] ${t.title} (score: ${t.score})`
    )
    .join("\n");

  const recentList = recentlyPostedTopics.join(", ");

  const categoriesText = AGENT_CONFIG.categories
    .map((c) => `- ${c.name}: "${c.template}"`)
    .join("\n");

  const mandatoryThemeBlock = forceTopic
    ? `MANDATORY THEME (overrides picking from trending — the whole post MUST stay inside this lane):
"${forceTopic}"

Choose ONE sharp angle inside it (e.g. one product’s stack, or a tight 2–3 product comparison of how requests flow: retrieval, models, safety, infra). Prefer category **ai_architecture** when it fits.
The trending list below is optional context only — do not replace the mandatory theme.

`
    : "";

  const pickCriteria = forceTopic
    ? `Pick the plan that is:
1. Faithful to the MANDATORY THEME (specific product(s) + concrete architecture layers)
2. NOT overlapping the same headline as RECENTLY POSTED (rephrase if close)
3. Likely to get saves/shares (educational diagram / comparison)
4. Easy to write with the brand voice`
    : `Pick the plan that is:
1. Trending RIGHT NOW (timely)
2. NOT recently posted by us
3. Likely to get saves/shares (educational + actionable)
4. Easy to write with the brand voice`;

  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 1600,
    messages: [
      {
        role: "user",
        content: `${BRAND_VOICE_PROMPT}

TASK: Plan ONE Instagram post for slotType="${slotType}".

${mandatoryThemeBlock}SLOT GOAL:
${slotType === "infographic" ? "Pick a topic that works as a tech explainer: problem → mechanism/diagram → solution (good for a multi-slide carousel OR a single diagram)." : "Pick a topic for a vertical 9:16 Reel: on-screen text slides (tech tip / breakdown), suitable for 15–30s faceless video."}

TRENDING TOPICS TODAY:
${topicsList}

RECENTLY POSTED (avoid these):
${recentList || "None yet"}

CONTENT CATEGORIES TO ROTATE:
${categoriesText}

${pickCriteria}

All string fields must be **plain text** (no Markdown **bold**, *italic*, or __ in JSON values).

Respond with ONLY valid JSON:
{
  "type": "${slotType}",
  "topic": "specific topic title",
  "category": "one of the category names",
  "hook": "One scroll-stopping line for the post (<= 15 words)",
  "angle": "unique angle (how we will frame it)",
  "targetEmotion": "${["curiosity", "surprise", "fomo", "motivation"].join(" | ")}",
  "hashtags": ["#tag1", "#tag2", "... up to ${AGENT_CONFIG.hashtags.maxPerPost} total"]
}`,
      },
    ],
  });

  const text = response.content[0]?.type === "text" ? response.content[0].text : "";
  const cleaned = extractJson(text).replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
  const parsed = JSON.parse(cleaned) as Omit<SlotPlan, "hashtags"> & { hashtags: string[] };

  parsed.hashtags = hashtagsFromConfig(parsed.hashtags ?? []);
  return parsed as SlotPlan;
}

