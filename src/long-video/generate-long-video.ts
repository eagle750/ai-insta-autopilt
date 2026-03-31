/**
 * Step 2 — after human approval: read plan JSON, run Veo per segment, concat ~30s MP4.
 *
 *   npm run video:long-generate
 *
 * Env:
 *   LONG_VIDEO_PLAN_IN  — default output/long-video-plan.json
 *   LONG_VIDEO_OUT      — default output/long-video-final.mp4
 */
import "../load-env";
import fs from "fs/promises";
import path from "path";
import type { LongVideoPlanFile } from "./types";
import { ffmpegConcatVideos, generateVeoSegmentToFile } from "./veo-segment";

async function main(): Promise<void> {
  const planRel =
    process.env.LONG_VIDEO_PLAN_IN?.trim() || path.join("output", "long-video-plan.json");
  const planPath = path.resolve(process.cwd(), planRel);
  const raw = await fs.readFile(planPath, "utf8");
  const plan = JSON.parse(raw) as LongVideoPlanFile;

  if (plan.version !== 1 || !plan.segments?.length) {
    throw new Error("Invalid long-video-plan.json");
  }

  const buildDir = path.join(process.cwd(), "output", "long-video-build");
  await fs.mkdir(buildDir, { recursive: true });

  const segmentPaths: string[] = [];
  for (let i = 0; i < plan.segments.length; i++) {
    const seg = plan.segments[i]!;
    const outSeg = path.join(buildDir, `segment-${String(i).padStart(2, "0")}.mp4`);
    // eslint-disable-next-line no-console
    console.log(`\n>>> Segment ${i + 1}/${plan.segments.length}: ${seg.title}`);
    await generateVeoSegmentToFile({
      prompt: seg.veoPrompt,
      negativePrompt: plan.negativePrompt,
      targetSeconds: seg.targetSeconds,
      outPath: outSeg,
    });
    segmentPaths.push(outSeg);
  }

  const outRel =
    process.env.LONG_VIDEO_OUT?.trim() || path.join("output", "long-video-final.mp4");
  const outPath = path.resolve(process.cwd(), outRel);
  await fs.mkdir(path.dirname(outPath), { recursive: true });

  // eslint-disable-next-line no-console
  console.log("\nStitching segments with ffmpeg…");
  await ffmpegConcatVideos(segmentPaths, outPath);

  // eslint-disable-next-line no-console
  console.log(`\nDone: ${outPath}`);
}

main().catch((e) => {
  // eslint-disable-next-line no-console
  console.error(e);
  process.exit(1);
});
