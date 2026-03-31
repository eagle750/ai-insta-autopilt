/**
 * Generate **one** Veo segment with the full pipeline:
 * - Diagram-heavy default RAG prompt (embeddings → vector space → nearest neighbors)
 * - generateAudio: false + silent stereo AAC (unless VEO_GENERATE_AUDIO=1)
 * - Strong long-form negative prompt
 *
 *   npm run video:one-segment
 *
 * Env:
 *   ONE_SEGMENT_PROMPT     — override full Veo prompt (optional)
 *   ONE_SEGMENT_OUT          — default output/one-segment-rag.mp4
 *   ONE_SEGMENT_SECONDS      — target length 4–8 (default 6)
 *   ONE_SEGMENT_NEGATIVE     — override negative prompt
 *   GEMINI_API_KEY, GEMINI_VIDEO_MODEL, AVATAR_IMAGE_PATH, VEO_GENERATE_AUDIO (same as other video scripts)
 */
import "../load-env";
import path from "path";
import {
  defaultOneSegmentRagPrompt,
  DEFAULT_NEGATIVE_PROMPT_LONGFORM,
} from "./avatar-bible";
import { generateVeoSegmentToFile } from "./veo-segment";

function parseSeconds(): number {
  const raw = process.env.ONE_SEGMENT_SECONDS?.trim() || "6";
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 4 || n > 8) return 6;
  return Math.round(n);
}

async function main(): Promise<void> {
  const prompt =
    process.env.ONE_SEGMENT_PROMPT?.trim() || defaultOneSegmentRagPrompt();
  const negative =
    process.env.ONE_SEGMENT_NEGATIVE?.trim() || DEFAULT_NEGATIVE_PROMPT_LONGFORM;
  const targetSec = parseSeconds();
  const outRel =
    process.env.ONE_SEGMENT_OUT?.trim() ||
    path.join("output", "one-segment-rag.mp4");
  const outPath = path.resolve(process.cwd(), outRel);

  // eslint-disable-next-line no-console
  console.log("One-segment RAG demo (diagram-heavy prompt + silent AAC by default)");
  // eslint-disable-next-line no-console
  console.log(`Target: ${targetSec}s → ${outPath}\n`);

  await generateVeoSegmentToFile({
    prompt,
    negativePrompt: negative,
    targetSeconds: targetSec,
    outPath,
  });

  // eslint-disable-next-line no-console
  console.log("\nDone. Open the file to review before running multi-segment.");
}

main().catch((e) => {
  // eslint-disable-next-line no-console
  console.error(e);
  process.exit(1);
});
