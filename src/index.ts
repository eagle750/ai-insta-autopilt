import "./load-env";
import path from "path";
import fs from "fs/promises";
import {
  AGENT_CONFIG,
  plannerContentType,
  resolveCarouselSlides,
  resolveFeedTheme,
} from "./config";
import { discoverTrendingTopics } from "./discover/aggregator";
import { planPostForSlot, type SlotPlan } from "./create/content-planner";
import { generateDiagramData } from "./create/diagram-writer";
import {
  generateCarouselImagePack,
  generateImagePrompt,
} from "./create/image-prompt-writer";
import { writeReelVideoPlan } from "./create/reel-writer";
import { renderToImage } from "./generate/image-renderer";
import {
  reelFrames,
  reelGeminiImagePrompts,
} from "./generate/reel-templates";
import { renderReel, stitchReelFromPngPaths } from "./generate/reel-renderer";
import {
  mixBackgroundMusicIntoVideo,
  resolveReelBackgroundMusicPath,
  resolveReelMusicVolume,
} from "./generate/reel-music";
import {
  generateImage,
  isGeminiImageConfigured,
  resolveGeminiImageSize,
} from "./generate/ai-image-renderer";
import {
  finalizeReelStill,
  finalizeSquareFeedImage,
} from "./generate/instagram-image-finalize";
import {
  architectureTemplate,
  cheatSheetTemplate,
  vsComparisonTemplate,
  factCardTemplate,
  codeTipTemplate,
  timelineTemplate,
  type ArchDiagram,
  type ArchStat,
  type CheatSheet,
  type VsComparison,
  type FactCard,
  type CodeTip,
  type Timeline,
} from "./generate/html-templates";
import { uploadFile } from "./publish/uploader";
import { getPublishProvider } from "./publish/instagram";
import { resolveSlotFromNow } from "./publish/scheduler";
import {
  getRecentTopics,
  initTopicHistory,
  savePostedTopic,
} from "./storage/topic-history";
import { logger } from "./utils/logger";

function buildR2Key(slotIndex: number): string {
  const d = new Date();
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  // Unique object key per publish — avoids R2/IG/CDN serving a previous run’s file at the same URL
  const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `instagram/${yyyy}-${mm}-${dd}/slot-${slotIndex}/diagram-${unique}.png`;
}

function buildR2KeyCarousel(slotIndex: number, slideIndex: number): string {
  const d = new Date();
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `instagram/${yyyy}-${mm}-${dd}/slot-${slotIndex}/carousel-s${slideIndex}-${unique}.png`;
}

function buildR2KeyReel(slotIndex: number): string {
  const d = new Date();
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  return `instagram/${yyyy}-${mm}-${dd}/slot-${slotIndex}/reel.mp4`;
}

function buildDiagramHtml(postData: Awaited<ReturnType<typeof generateDiagramData>>): string {
  const d = postData.data;
  switch (postData.format) {
    case "architecture": {
      const arch = d as unknown as ArchDiagram;
      const statsRaw = (Array.isArray(arch.stats) ? arch.stats : []) as unknown[];
      const stats: ArchStat[] = statsRaw
        .filter((s) => !!s && typeof s === "object")
        .slice(0, 3)
        .map((s) => {
          const o = s as Record<string, unknown>;
          return {
            value: String(o.value ?? "—"),
            label: String(o.label ?? "—"),
          };
        });
      return architectureTemplate({
        title: arch.title || "System architecture",
        subtitle: arch.subtitle,
        insight: typeof arch.insight === "string" ? arch.insight : undefined,
        stats: stats.length > 0 ? stats : undefined,
        boxes: Array.isArray(arch.boxes) ? arch.boxes : [],
        connections: Array.isArray(arch.connections) ? arch.connections : [],
      });
    }
    case "cheatsheet": {
      const c = d as unknown as CheatSheet;
      return cheatSheetTemplate({
        title: c.title || "Cheat sheet",
        subtitle: c.subtitle,
        items: Array.isArray(c.items) ? c.items : [],
        columns: c.columns,
      });
    }
    case "comparison": {
      const v = d as unknown as VsComparison;
      return vsComparisonTemplate({
        title: v.title || "Comparison",
        leftLabel: v.leftLabel || "A",
        rightLabel: v.rightLabel || "B",
        rows: Array.isArray(v.rows) ? v.rows : [],
        winner: v.winner,
        verdict: typeof v.verdict === "string" ? v.verdict : undefined,
      });
    }
    case "fact": {
      const f = d as unknown as FactCard;
      return factCardTemplate({
        title: f.title || "Did you know",
        bigNumber: f.bigNumber ?? "?",
        unit: f.unit,
        description: f.description || "",
        source: f.source,
        facts: f.facts,
      });
    }
    case "codetip": {
      const code = d as unknown as CodeTip;
      return codeTipTemplate({
        title: code.title || "Code tip",
        language: code.language || "Code",
        badCode: code.badCode,
        goodCode: code.goodCode || "// example",
        explanation: code.explanation || "",
        proTip: typeof code.proTip === "string" ? code.proTip : undefined,
      });
    }
    case "timeline": {
      const t = d as unknown as Timeline;
      return timelineTemplate({
        title: t.title || "Timeline",
        subtitle: t.subtitle,
        events: Array.isArray(t.events) ? t.events : [],
      });
    }
    default:
      return architectureTemplate({
        title: "Architecture",
        boxes: [],
        connections: [],
      });
  }
}

async function run(): Promise<void> {
  const slot = resolveSlotFromNow();
  const slotIndex = slot.index;
  const publisher = getPublishProvider();
  // eslint-disable-next-line no-console
  console.log(`Using publish provider: ${publisher.name}`);
  // eslint-disable-next-line no-console
  console.log("To switch providers, change PUBLISH_PROVIDER env var");
  // eslint-disable-next-line no-console
  console.log(`Current: PUBLISH_PROVIDER=${process.env.PUBLISH_PROVIDER || "late"}`);

  logger.info("Starting Instagram autopilot run", {
    slotIndex,
    slotFormat: slot.format,
    feedTheme:
      slot.format === "single" ? resolveFeedTheme(slot) : undefined,
    carouselSlides:
      slot.format === "carousel" ? resolveCarouselSlides(slot) : undefined,
    timezone: AGENT_CONFIG.timezone,
    geminiImageEnabled: isGeminiImageConfigured(),
  });

  await initTopicHistory();

  logger.info("Discovering trending topics...");
  const trendingTopics = await discoverTrendingTopics();
  logger.info("Topics discovered", { count: trendingTopics.length });

  logger.info("Fetching recent posted topics...");
  const recentTopics = await getRecentTopics(30);

  logger.info("Planning one post for this slot...");
  const planned: SlotPlan = await planPostForSlot(
    trendingTopics,
    recentTopics,
    plannerContentType(slot.format)
  );

  if (slot.format !== "reel") {
    const trendContext = [
      planned.hook,
      planned.angle,
      `Category: ${planned.category}`,
    ]
      .filter(Boolean)
      .join("\n");

    if (isGeminiImageConfigured()) {
      try {
        const carouselSlides = resolveCarouselSlides(slot);

        if (carouselSlides === 1) {
          logger.info("Generating single infographic prompt (Claude)…");
          const pack = await generateImagePrompt(
            planned.topic,
            trendContext,
            resolveFeedTheme(slot)
          );
          logger.info("Generating 1080×1080 image (Gemini)…", {
            geminiImageSize: resolveGeminiImageSize(),
          });
          const { buffer: rawGemini } = await generateImage(pack.imagePrompt, {
            aspectRatio: "1:1",
          });

          logger.info("Finalizing for Instagram (Lanczos downscale → 1080×1080 PNG)…");
          const imageBytes = await finalizeSquareFeedImage(rawGemini);

          logger.info("Uploading image to R2…");
          const key = buildR2Key(slotIndex);
          const imageUrl = await uploadFile(key, imageBytes, "image/png");

          const caption = [pack.caption, pack.hashtags].filter(Boolean).join("\n\n").trim();

          logger.info("Publishing single image to Instagram…");
          const result = await publisher.publishSingleImage(imageUrl, caption);

          await savePostedTopic(planned.topic, planned.category, result.id);
          logger.info("Post published (Gemini single image)", {
            instagramId: result.id,
            provider: result.provider,
          });
          return;
        }

        logger.info("Generating carousel storyboard (Claude)…", {
          slides: carouselSlides,
        });
        const carouselPack = await generateCarouselImagePack(
          planned.topic,
          trendContext,
          carouselSlides
        );

        logger.info("Generating carousel frames (Gemini)…", {
          geminiImageSize: resolveGeminiImageSize(),
          labels: carouselPack.slides.map((s) => s.slideLabel),
        });

        const imageUrls: string[] = [];
        for (let i = 0; i < carouselPack.slides.length; i++) {
          const slide = carouselPack.slides[i]!;
          logger.info(`Carousel frame ${i + 1}/${carouselPack.slides.length}`, {
            role: slide.role,
            label: slide.slideLabel,
          });
          const { buffer: rawGemini } = await generateImage(slide.imagePrompt, {
            aspectRatio: "1:1",
          });
          const imageBytes = await finalizeSquareFeedImage(rawGemini);
          const key = buildR2KeyCarousel(slotIndex, i);
          imageUrls.push(await uploadFile(key, imageBytes, "image/png"));
        }

        const caption = [carouselPack.caption, carouselPack.hashtags]
          .filter(Boolean)
          .join("\n\n")
          .trim();

        logger.info("Publishing carousel to Instagram…", { images: imageUrls.length });
        const result = await publisher.publishCarousel(imageUrls, caption);

        await savePostedTopic(planned.topic, planned.category, result.id);
        logger.info("Post published (Gemini carousel)", {
          instagramId: result.id,
          provider: result.provider,
          slides: imageUrls.length,
        });
        return;
      } catch (err) {
        const msg = String((err as Error)?.message ?? err);
        const quota =
          msg.includes("429") ||
          msg.includes("RESOURCE_EXHAUSTED") ||
          msg.includes("quota");
        logger.warn("Gemini infographic path failed; falling back to Puppeteer HTML templates", {
          message: msg.slice(0, 500),
          hint: quota
            ? "Gemini image quota/billing: check https://ai.dev/rate-limit and AI Studio billing, or wait and retry."
            : "See message above (model name, API key, or network).",
        });
      }
    } else {
      logger.info("GEMINI_API_KEY not set — infographic will use Puppeteer templates only");
    }

    logger.info("Generating diagram post (Claude)…");
    const postData = await generateDiagramData(planned.topic, trendContext);
    logger.info("Diagram format chosen", { format: postData.format });

    const html = buildDiagramHtml(postData);

    logger.info("Rendering 1080×1080 PNG (Puppeteer)…");
    const png = await renderToImage(html);

    logger.info("Uploading image to R2…");
    const key = buildR2Key(slotIndex);
    const imageUrl = await uploadFile(key, png, "image/png");

    const caption = [postData.caption, postData.hashtags].filter(Boolean).join("\n\n").trim();

    logger.info("Publishing single image to Instagram…");
    const result = await publisher.publishSingleImage(imageUrl, caption);

    await savePostedTopic(planned.topic, planned.category, result.id);
    logger.info("Post published (Puppeteer template)", {
      instagramId: result.id,
      provider: result.provider,
    });
    return;
  }

  logger.info("Generating reel slide plan (Claude)...");
  const plan = await writeReelVideoPlan(
    planned.topic,
    planned.hook,
    planned.angle,
    planned.category,
    planned.hashtags
  );

  const htmlFrames = reelFrames(plan);
  const geminiPrompts = reelGeminiImagePrompts(plan);

  const outDir = path.join(process.cwd(), "output");
  await fs.mkdir(outDir, { recursive: true });
  const outMp4 = path.join(
    outDir,
    `reel-${new Date().toISOString().slice(0, 10)}-slot-${slotIndex}.mp4`
  );

  let mp4: Buffer;

  if (
    isGeminiImageConfigured() &&
    geminiPrompts.length === htmlFrames.length
  ) {
    try {
      logger.info("Rendering reel frames (Gemini + ffmpeg)…", {
        frames: geminiPrompts.length,
      });
      const tmpGem = path.join(process.cwd(), `tmp-reel-gemini-${Date.now()}`);
      await fs.mkdir(tmpGem, { recursive: true });
      try {
        const pngPaths: string[] = [];
        for (let i = 0; i < geminiPrompts.length; i++) {
          const { buffer: rawFrame } = await generateImage(geminiPrompts[i]!, {
            aspectRatio: "9:16",
          });
          const frameBuf = await finalizeReelStill(rawFrame);
          const fp = path.join(
            tmpGem,
            `frame-${String(i).padStart(3, "0")}.png`
          );
          await fs.writeFile(fp, frameBuf);
          pngPaths.push(fp);
        }
        mp4 = await stitchReelFromPngPaths(pngPaths, outMp4);
      } finally {
        await fs.rm(tmpGem, { recursive: true, force: true }).catch(() => {});
      }
    } catch (err) {
      logger.warn("Gemini reel path failed; falling back to Puppeteer", {
        message: String((err as Error)?.message ?? err),
      });
      logger.info("Rendering reel MP4 (Puppeteer + ffmpeg)…", {
        frames: htmlFrames.length,
      });
      mp4 = await renderReel(htmlFrames, outMp4);
    }
  } else {
    if (isGeminiImageConfigured() && geminiPrompts.length !== htmlFrames.length) {
      logger.warn("Reel Gemini prompt count mismatch; using Puppeteer", {
        prompts: geminiPrompts.length,
        htmlFrames: htmlFrames.length,
      });
    }
    logger.info("Rendering reel MP4 (Puppeteer + ffmpeg)…", {
      frames: htmlFrames.length,
    });
    mp4 = await renderReel(htmlFrames, outMp4);
  }

  const musicConfigured = process.env.REEL_BACKGROUND_MUSIC?.trim();
  const musicPath = await resolveReelBackgroundMusicPath();
  if (musicPath) {
    const mixedPath = path.join(
      outDir,
      `reel-mixed-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.mp4`
    );
    try {
      await mixBackgroundMusicIntoVideo(
        outMp4,
        musicPath,
        mixedPath,
        resolveReelMusicVolume()
      );
      mp4 = await fs.readFile(mixedPath);
      await fs.writeFile(outMp4, mp4);
      await fs.unlink(mixedPath).catch(() => {});
      logger.info("Mixed background music into reel (loop + fade)", {
        track: path.basename(musicPath),
        volume: resolveReelMusicVolume(),
      });
    } catch (err) {
      logger.warn("Could not mix reel music; uploading silent video", {
        message: String((err as Error)?.message ?? err),
      });
    }
  } else if (musicConfigured) {
    logger.warn("REEL_BACKGROUND_MUSIC is set but file not found — publishing silent reel", {
      path: musicConfigured,
    });
  }

  logger.info("Uploading reel video to R2…");
  const key = buildR2KeyReel(slotIndex);
  const videoUrl = await uploadFile(key, mp4, "video/mp4");

  const caption = plan.caption.trim();

  logger.info("Publishing Reel to Instagram…");
  const result = await publisher.publishReel(videoUrl, caption);

  if (plan.firstComment?.trim()) {
    await publisher.postFirstComment(result.id, plan.firstComment.trim());
  }

  await savePostedTopic(planned.topic, planned.category, result.id);
  logger.info("Reel published", {
    instagramId: result.id,
    provider: result.provider,
    localMp4: outMp4,
  });
}

run().catch((err) => {
  logger.error("Run failed", { message: String(err?.message ?? err) });
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});
