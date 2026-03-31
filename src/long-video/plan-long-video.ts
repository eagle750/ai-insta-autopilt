/**
 * Step 1 — propose a ~30s multi-segment AI video (no Veo). Writes output/long-video-plan.json
 *
 *   npm run video:long-plan
 *
 * Env:
 *   LONG_VIDEO_TOPIC  — optional seed (otherwise Claude picks a fresh tech topic)
 *   LONG_VIDEO_PLAN_OUT — default output/long-video-plan.json
 */
import "../load-env";
import fs from "fs/promises";
import path from "path";
import Anthropic from "@anthropic-ai/sdk";
import {
  AVATAR_BIBLE,
  SETTING_BIBLE,
  VISUAL_RULES_LONGFORM,
  DEFAULT_NEGATIVE_PROMPT_LONGFORM,
} from "./avatar-bible";
import type { LongVideoPlanFile, LongVideoSegmentPlan } from "./types";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });

function extractJson(text: string): string {
  const first = text.indexOf("{");
  const last = text.lastIndexOf("}");
  if (first === -1 || last === -1) return text.trim();
  return text.slice(first, last + 1);
}

async function main(): Promise<void> {
  if (!process.env.ANTHROPIC_API_KEY?.trim()) {
    throw new Error("ANTHROPIC_API_KEY is required for planning");
  }

  const seedTopic = process.env.LONG_VIDEO_TOPIC?.trim();
  const outRel =
    process.env.LONG_VIDEO_PLAN_OUT?.trim() || path.join("output", "long-video-plan.json");
  const outPath = path.resolve(process.cwd(), outRel);

  const systemContext = `${AVATAR_BIBLE}

${SETTING_BIBLE}

${VISUAL_RULES_LONGFORM}

We will generate **5 separate Veo clips** (each ~6 seconds, trimmed) and stitch to **~30 seconds** total. Each segment must work as a **standalone Veo prompt** (one continuous shot, no cuts inside the clip) but together they tell one story: hook → context → core idea → example or detail → memorable close.`;

  const userMsg = `Plan ONE educational vertical video (~30 seconds total = five 6-second segments).

${seedTopic ? `Seed topic (stay close to this): "${seedTopic}"` : "Pick any single fresh, interesting tech topic suitable for a general audience (not vague — one clear concept: e.g. caching, JWTs, CDNs, DNS, GPUs, OAuth, etc.)."}

Output ONLY valid JSON:
{
  "title": "Working title for the series episode",
  "overallTopic": "The one concept in plain language",
  "logline": "One sentence hook for a human approver (no jargon wall)",
  "segments": [
    {
      "index": 0,
      "title": "short label",
      "beat": "what the viewer learns this 6 seconds",
      "veoPrompt": "FULL English Veo prompt: MUST include (1) host + room, (2) a **detailed laptop screen and/or hologram** with abstract animated diagrams per the beat — not a blank screen, (3) host **pointing at specific graphic elements**, (4) camera move, (5) forbid readable sentences on screen — shapes/motion only"
    }
  ]
}

RULES:
- Exactly **5** segments, index 0..4.
- Each **veoPrompt** must spend **at least half its word count** describing **what the on-screen / hologram graphics show and how they animate** during the 6 seconds.
- Forbidden: prompts that only describe the host gesturing without a concrete diagram (nodes, arrows, dots, icons, beams, funnels, etc.).
- Each segment = **one camera idea** — **no** "then cut to" inside a segment.
- Factual care: no made-up company drama; teach the mechanism.
- **targetSeconds** is always 6 for every segment (omit from JSON; we set it in code).`;

  const response = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 6000,
    messages: [
      { role: "user", content: systemContext + "\n\n---\n\n" + userMsg },
    ],
  });

  const text = response.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");

  const cleaned = extractJson(text)
    .replace(/```json\n?/g, "")
    .replace(/```\n?/g, "")
    .trim();

  const raw = JSON.parse(cleaned) as {
    title?: string;
    overallTopic?: string;
    logline?: string;
    segments?: Array<{
      index?: number;
      title?: string;
      beat?: string;
      veoPrompt?: string;
    }>;
  };

  if (!raw.segments || !Array.isArray(raw.segments) || raw.segments.length !== 5) {
    throw new Error(`Expected 5 segments, got ${raw.segments?.length ?? 0}`);
  }

  const segments: LongVideoSegmentPlan[] = raw.segments.map((s, i) => ({
    index: typeof s.index === "number" ? s.index : i,
    title: String(s.title ?? `Part ${i + 1}`),
    beat: String(s.beat ?? ""),
    veoPrompt: String(s.veoPrompt ?? "").trim(),
    targetSeconds: 6,
  }));

  for (const s of segments) {
    if (!s.veoPrompt) throw new Error(`Segment ${s.index} missing veoPrompt`);
  }

  const plan: LongVideoPlanFile = {
    version: 1,
    title: String(raw.title ?? "Tech explainer"),
    overallTopic: String(raw.overallTopic ?? ""),
    logline: String(raw.logline ?? ""),
    totalTargetSeconds: 30,
    segmentCount: 5,
    segments,
    negativePrompt: DEFAULT_NEGATIVE_PROMPT_LONGFORM,
    createdAt: new Date().toISOString(),
  };

  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await fs.writeFile(outPath, JSON.stringify(plan, null, 2), "utf8");

  // eslint-disable-next-line no-console
  console.log("\n========== LONG VIDEO PLAN (review before generating) ==========\n");
  // eslint-disable-next-line no-console
  console.log(`Title: ${plan.title}`);
  // eslint-disable-next-line no-console
  console.log(`Topic: ${plan.overallTopic}`);
  // eslint-disable-next-line no-console
  console.log(`Logline: ${plan.logline}`);
  // eslint-disable-next-line no-console
  console.log(`\n~${plan.totalTargetSeconds}s total (${plan.segmentCount} × ~6s segments)\n`);
  for (const s of plan.segments) {
    // eslint-disable-next-line no-console
    console.log(`— Segment ${s.index + 1}/5: ${s.title}`);
    // eslint-disable-next-line no-console
    console.log(`  Beat: ${s.beat}\n`);
  }
  // eslint-disable-next-line no-console
  console.log(`Plan file: ${outPath}`);
  // eslint-disable-next-line no-console
  console.log(
    "\nWhen approved, run:  npm run video:long-generate\n(strips ~30s from Veo; billed per segment)\n"
  );
}

main().catch((e) => {
  // eslint-disable-next-line no-console
  console.error(e);
  process.exit(1);
});
