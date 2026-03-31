import "./load-env";
import path from "path";
import fs from "fs/promises";
import {
  AGENT_CONFIG,
  plannerContentType,
  resolveCarouselSlides,
  resolveReelRendererMode,
  type PostingSlot,
} from "./config";
import { discoverTrendingTopics } from "./discover/aggregator";
import { planPostForSlot, type SlotPlan } from "./create/content-planner";
import {
  finalizeStorySelfContainedCopy,
  proofreadGeminiImagePrompt,
  reviewCarouselImagePack,
  reviewInfographicPack,
  reviewReelGeminiPrompts,
  reviewSlotPlanCopy,
  skipCopyReview,
  storySelfContainedCopy,
  type StorySelfContainedCopy,
} from "./create/copy-review";
import {
  generateCarouselImagePack,
  generateImagePrompt,
} from "./create/image-prompt-writer";
import { planSingleBentoFromContext } from "./create/single-bento-plan";
import { writeReelVideoPlan } from "./create/reel-writer";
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
  resolveCarouselFeedAspect,
  resolveGeminiImageSize,
} from "./generate/ai-image-renderer";
import {
  appendCarouselDensityGuard,
  appendImagePromptGridGuard,
  appendReelAntiWireframeGuard,
  sanitizeInstagramUserText,
  warnIfCarouselBriefContainsMarkdown,
} from "./instagram-guardrails";
import {
  finalizeFeedCaptionBlock,
  proofreadReelPublishCopy,
} from "./instagram-reachability";
import { renderBentoFeedPng } from "./generate/bento-feed-html";
import {
  finalizeReelStill,
  finalizeSquareFeedImage,
  finalizeStoryPortraitImage,
  finalizeVertical916FeedImage,
} from "./generate/instagram-image-finalize";
import { uploadFile } from "./publish/uploader";
import {
  runPublishApprovalGate,
} from "./publish/pre-publish-approval";
import {
  buildR2KeyCarousel,
  buildR2KeyFeedDiagram,
  buildR2KeyReel,
  buildR2KeyStory,
} from "./publish/r2-keys";
import {
  getPublishProvider,
  type IPublishProvider,
  type PublishResult,
} from "./publish/instagram";
import { resolveSlotFromNow } from "./publish/scheduler";
import {
  getRecentTopics,
  initTopicHistory,
  savePostedTopic,
} from "./storage/topic-history";
import { logger } from "./utils/logger";

/** Mandatory single-image briefs default to Puppeteer HTML (perfect type). Set SINGLE_FEED_RENDERER=gemini to force diffusion. */
function wantsPuppeteerSingleFromBrief(trendContext: string): boolean {
  if (!trendContext.includes("MANDATORY SINGLE INFOGRAPHIC BRIEF")) return false;
  const v = process.env.SINGLE_FEED_RENDERER?.trim().toLowerCase();
  if (v === "gemini" || v === "diffusion" || v === "ai" || v === "image") return false;
  return true;
}

/** Optional path (repo-relative or absolute) to a text brief — appended to carousel/single context for pixel-accurate replays. */
async function loadCarouselBriefFile(): Promise<string> {
  const file = process.env.CAROUSEL_BRIEF_FILE?.trim();
  if (!file) return "";
  try {
    const abs = path.isAbsolute(file) ? file : path.resolve(process.cwd(), file);
    const text = (await fs.readFile(abs, "utf8")).trim();
    if (!text) return "";
    warnIfCarouselBriefContainsMarkdown(text);
    return `--- MANDATORY CAROUSEL BRIEF (exact slide content; light theme) ---\n${text}`;
  } catch (e) {
    logger.warn("CAROUSEL_BRIEF_FILE could not be read", {
      file,
      message: String((e as Error).message),
    });
    return "";
  }
}

function wantsPostInstagramStory(): boolean {
  const v = process.env.POST_INSTAGRAM_STORY?.trim().toLowerCase();
  return v === "1" || v === "true" || v === "yes";
}

/** When true: publish **only** a Story — no feed post, carousel, or reel. */
function wantsStoryOnly(): boolean {
  const v = process.env.STORY_ONLY?.trim().toLowerCase();
  return v === "1" || v === "true" || v === "yes";
}

/** 3:4 story PNG bytes (no upload). */
async function renderInstagramStoryStillBuffer(planned: SlotPlan): Promise<Buffer> {
  if (!isGeminiImageConfigured()) {
    throw new Error("Story image requires GEMINI_API_KEY");
  }
  let bundle: StorySelfContainedCopy;
  if (!skipCopyReview()) {
    bundle = await storySelfContainedCopy(planned);
  } else {
    bundle = finalizeStorySelfContainedCopy({
      headline: planned.hook,
      lead: `${planned.topic}\n\n${planned.angle}`.slice(0, 720),
      bullets: [
        planned.angle.slice(0, 180),
        planned.topic.slice(0, 180),
        "Validate claims before changing your stack.",
        "Watch pricing, latency, and safety tradeoffs.",
        `Follow ${AGENT_CONFIG.handle} for the full decode.`,
      ],
      ribbon: "Update | Builders | Roadmap | Verify",
      takeaway: `Follow ${AGENT_CONFIG.handle} for breakdowns.`,
    });
  }

  const footerLine = wantsStoryOnly()
    ? `Follow for daily tech · ${AGENT_CONFIG.handle}`
    : `New on the grid · ${AGENT_CONFIG.handle}`;

  const ribbonLine = bundle.ribbon.trim();
  const storyPrompt = `Create a **maximum-density** Instagram Story illustration: 3:4 portrait, **light editorial only** (warm off-white paper, white cards — never dark mode or neon-on-navy). Target **≥92% of the canvas** covered by structured content — **no large empty paper bands** top or bottom.

**Layout:** Use a **main column (~72% width)** for stacked cards and a **narrow right rail (~26%)** for a vertical stack of **keyword chips** (from the ribbon line below), each chip 2–4 words, full rail height — no blank rail.

Typeset **verbatim** (exact spelling and punctuation, no paraphrase):

1) **HEADLINE** (top card, largest type): ${JSON.stringify(bundle.headline)}

2) **CONTEXT** (second card, body size, many wrapped lines — keep readable): ${JSON.stringify(bundle.lead)}

3) **KEY POINTS** (third card, tight rows, slightly smaller than context): exactly five bullet rows, each starting with • and the line exactly:
   • ${JSON.stringify(bundle.bullets[0])}
   • ${JSON.stringify(bundle.bullets[1])}
   • ${JSON.stringify(bundle.bullets[2])}
   • ${JSON.stringify(bundle.bullets[3])}
   • ${JSON.stringify(bundle.bullets[4])}

4) **KEYWORD RAIL** (right column, vertical): split ${JSON.stringify(ribbonLine || "News | Builders | Stack | Next")} on " | " into separate chips; render each as its own small rounded pill or label, stacked top-to-bottom.

5) **TAKEAWAY** (full-width band or card below bullets, emphasized): ${JSON.stringify(bundle.takeaway)}

6) **FOOTER** (smallest type): ${JSON.stringify(footerLine)}

Visual: warm off-white paper background, white rounded cards, soft shadows; indigo / coral / teal as **border accents only**. **Never** print hex codes, #symbols, or RGB numbers as text. Figma-sharp sans-serif; strong hierarchy; **tight** vertical gaps between cards. Place the footer **slightly above** the bottom edge (~36–48px) so nothing clips.`;

  const storyPromptForGemini =
    !skipCopyReview() ? await proofreadGeminiImagePrompt(storyPrompt) : storyPrompt;

  logger.info("Generating 3:4 portrait still for Instagram Story…");
  const { buffer: raw } = await generateImage(storyPromptForGemini, { aspectRatio: "3:4" });
  return finalizeStoryPortraitImage(raw);
}

/**
 * One Instagram Story image (3:4 portrait, Late.dev–safe). Requires Gemini.
 * Does not run pre-publish approval (used as sidecar after feed); STORY_ONLY path gates separately.
 */
async function publishInstagramStoryStill(
  publisher: IPublishProvider,
  slotIndex: number,
  _slot: PostingSlot,
  planned: SlotPlan
): Promise<PublishResult> {
  const storyPng = await renderInstagramStoryStillBuffer(planned);
  const storyKey = buildR2KeyStory(slotIndex);
  const storyUrl = await uploadFile(storyKey, storyPng, "image/png");
  return publisher.publishStory(storyUrl, "image");
}

/**
 * Optional **second** publish after a feed/reel: set `POST_INSTAGRAM_STORY=1`.
 * For **story only** with no grid post, use `STORY_ONLY=1` instead (handled earlier in `run`).
 */
async function maybePostInstagramStory(
  publisher: IPublishProvider,
  slotIndex: number,
  slot: PostingSlot,
  planned: SlotPlan,
  options: { mode: "reel_video"; videoUrl: string } | { mode: "story_still" }
): Promise<void> {
  if (!wantsPostInstagramStory()) return;
  try {
    if (options.mode === "reel_video") {
      const r = await publisher.publishStory(options.videoUrl, "video");
      logger.info("Instagram Story published (video)", { instagramStoryId: r.id });
      return;
    }
    const r = await publishInstagramStoryStill(publisher, slotIndex, slot, planned);
    logger.info("Instagram Story published (3:4 portrait image)", { instagramStoryId: r.id });
  } catch (e) {
    logger.warn("POST_INSTAGRAM_STORY failed", { message: String((e as Error)?.message ?? e) });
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
    feedTheme: "light",
    carouselSlides:
      slot.format === "carousel" ? resolveCarouselSlides(slot) : undefined,
    timezone: AGENT_CONFIG.timezone,
    geminiImageEnabled: isGeminiImageConfigured(),
    storyOnly: wantsStoryOnly(),
  });

  await initTopicHistory();

  logger.info("Discovering trending topics...");
  const trendingTopics = await discoverTrendingTopics();
  logger.info("Topics discovered", { count: trendingTopics.length });

  logger.info("Fetching recent posted topics...");
  const recentTopics = await getRecentTopics(30);

  logger.info("Planning one post for this slot...");
  let planned: SlotPlan = await planPostForSlot(
    trendingTopics,
    recentTopics,
    wantsStoryOnly() ? "infographic" : plannerContentType(slot.format)
  );

  if (!skipCopyReview()) {
    planned = await reviewSlotPlanCopy(planned);
    logger.info("Copy review applied (hook/topic/angle spelling and clarity)");
  }

  if (wantsStoryOnly()) {
    logger.info("STORY_ONLY: skipping feed/reel/carousel — publishing one Instagram Story only");
    const storyPng = await renderInstagramStoryStillBuffer(planned);
    const storyCaption = `${planned.hook}\n\n${planned.topic}`.slice(0, 900);
    const gate = await runPublishApprovalGate({
      contentKind: "story_only",
      slotIndex,
      planned,
      caption: storyCaption,
      assets: [{ filename: "story.png", buffer: storyPng }],
      wantedStorySidecar: false,
    });
    if (gate === "abort" || gate === "deferred") {
      logger.info("STORY_ONLY: publish not confirmed or deferred — nothing posted to Instagram", {
        gate,
      });
      return;
    }
    const storyKey = buildR2KeyStory(slotIndex);
    const storyUrl = await uploadFile(storyKey, storyPng, "image/png");
    const r = await publisher.publishStory(storyUrl, "image");
    await savePostedTopic(planned.topic, planned.category, r.id);
    logger.info("Story-only run complete", {
      instagramStoryId: r.id,
      provider: r.provider,
    });
    return;
  }

  if (slot.format !== "reel") {
    const briefAppend = await loadCarouselBriefFile();
    if (briefAppend) {
      logger.info("Carousel/single context includes CAROUSEL_BRIEF_FILE (mandatory slide copy)");
    }
    const trendContext = [
      planned.hook,
      planned.angle,
      `Category: ${planned.category}`,
      briefAppend,
    ]
      .filter(Boolean)
      .join("\n");

    if (isGeminiImageConfigured()) {
      try {
        const carouselSlides = resolveCarouselSlides(slot);

        if (carouselSlides === 1) {
          const useHtmlBento =
            wantsPuppeteerSingleFromBrief(trendContext) &&
            Boolean(process.env.ANTHROPIC_API_KEY?.trim());

          if (useHtmlBento) {
            try {
              logger.info(
                "Single feed: rendering mandatory brief as HTML bento (Puppeteer — crisp typography, no diffusion text)"
              );
              const bentoPlan = await planSingleBentoFromContext(planned.topic, trendContext);
              const imageBytes = await renderBentoFeedPng(bentoPlan);

              const caption = await finalizeFeedCaptionBlock(
                bentoPlan.caption,
                bentoPlan.hashtags,
                planned.topic,
                "feed.single"
              );

              const gate = await runPublishApprovalGate({
                contentKind: "single_image",
                slotIndex,
                planned,
                caption,
                assets: [{ filename: "preview-feed.png", buffer: imageBytes }],
                wantedStorySidecar: wantsPostInstagramStory(),
              });
              if (gate === "abort" || gate === "deferred") {
                logger.info("Single feed (bento): publish not confirmed or deferred", { gate });
                return;
              }

              logger.info("Uploading image to R2…");
              const key = buildR2KeyFeedDiagram(slotIndex);
              const imageUrl = await uploadFile(key, imageBytes, "image/png");

              logger.info("Publishing single image to Instagram…");
              const result = await publisher.publishSingleImage(imageUrl, caption);

              await savePostedTopic(planned.topic, planned.category, result.id);
              logger.info("Post published (Puppeteer bento single)", {
                instagramId: result.id,
                provider: result.provider,
              });
              await maybePostInstagramStory(publisher, slotIndex, slot, planned, {
                mode: "story_still",
              });
              return;
            } catch (err) {
              logger.warn("Puppeteer bento single failed; falling back to Gemini if configured", {
                message: String((err as Error)?.message ?? err),
              });
            }
          }

          if (!isGeminiImageConfigured()) {
            throw new Error(
              "Single-image slot needs GEMINI_API_KEY (or fix Puppeteer/Anthropic for HTML bento path)"
            );
          }

          logger.info("Generating single infographic prompt (Claude)…");
          let pack = await generateImagePrompt(planned.topic, trendContext);
          if (!skipCopyReview()) {
            pack = await reviewInfographicPack(pack);
            logger.info("Gemini image prompt copy-reviewed");
          }
          logger.info("Generating 1080×1080 image (Gemini)…", {
            geminiImageSize: resolveGeminiImageSize(),
          });
          const { buffer: rawGemini } = await generateImage(
            appendImagePromptGridGuard(pack.imagePrompt),
            {
              aspectRatio: "1:1",
            }
          );

          logger.info("Finalizing for Instagram (Lanczos downscale → 1080×1080 PNG)…");
          const imageBytes = await finalizeSquareFeedImage(rawGemini);

          const caption = await finalizeFeedCaptionBlock(
            pack.caption,
            pack.hashtags,
            planned.topic,
            "feed.single"
          );

          const gate = await runPublishApprovalGate({
            contentKind: "single_image",
            slotIndex,
            planned,
            caption,
            assets: [{ filename: "preview-feed.png", buffer: imageBytes }],
            wantedStorySidecar: wantsPostInstagramStory(),
          });
          if (gate === "abort" || gate === "deferred") {
            logger.info("Single feed (Gemini): publish not confirmed or deferred", { gate });
            return;
          }

          logger.info("Uploading image to R2…");
          const key = buildR2KeyFeedDiagram(slotIndex);
          const imageUrl = await uploadFile(key, imageBytes, "image/png");

          logger.info("Publishing single image to Instagram…");
          const result = await publisher.publishSingleImage(imageUrl, caption);

          await savePostedTopic(planned.topic, planned.category, result.id);
          logger.info("Post published (Gemini single image)", {
            instagramId: result.id,
            provider: result.provider,
          });
          await maybePostInstagramStory(publisher, slotIndex, slot, planned, {
            mode: "story_still",
          });
          return;
        }

        logger.info("Generating carousel storyboard (Claude)…", {
          slides: carouselSlides,
        });
        let carouselPack = await generateCarouselImagePack(
          planned.topic,
          trendContext,
          carouselSlides
        );
        if (!skipCopyReview()) {
          carouselPack = await reviewCarouselImagePack(carouselPack);
          logger.info(
            "Carousel image prompts copy-reviewed (typo fix + layout-risk scan; see [image-prompt-qc] logs)"
          );
        }

        const carouselAspect = resolveCarouselFeedAspect();
        logger.info("Generating carousel frames (Gemini)…", {
          geminiImageSize: resolveGeminiImageSize(),
          aspectRatio: carouselAspect,
          labels: carouselPack.slides.map((s) => s.slideLabel),
        });

        const slideBuffers: Buffer[] = [];
        for (let i = 0; i < carouselPack.slides.length; i++) {
          const slide = carouselPack.slides[i]!;
          logger.info(`Carousel frame ${i + 1}/${carouselPack.slides.length}`, {
            role: slide.role,
            label: slide.slideLabel,
          });
          const { buffer: rawGemini } = await generateImage(
            appendCarouselDensityGuard(
              appendImagePromptGridGuard(slide.imagePrompt)
            ),
            {
              aspectRatio: carouselAspect,
            }
          );
          slideBuffers.push(
            carouselAspect === "9:16"
              ? await finalizeVertical916FeedImage(rawGemini)
              : await finalizeSquareFeedImage(rawGemini)
          );
        }

        const caption = await finalizeFeedCaptionBlock(
          carouselPack.caption,
          carouselPack.hashtags,
          planned.topic,
          "feed.carousel"
        );

        const gate = await runPublishApprovalGate({
          contentKind: "carousel",
          slotIndex,
          planned,
          caption,
          assets: slideBuffers.map((buf, i) => ({
            filename: `slide-${i}.png`,
            buffer: buf,
          })),
          wantedStorySidecar: wantsPostInstagramStory(),
        });
        if (gate === "abort" || gate === "deferred") {
          logger.info("Carousel: publish not confirmed or deferred", { gate });
          return;
        }

        const imageUrls: string[] = [];
        for (let i = 0; i < slideBuffers.length; i++) {
          const key = buildR2KeyCarousel(slotIndex, i);
          imageUrls.push(await uploadFile(key, slideBuffers[i]!, "image/png"));
        }

        logger.info("Publishing carousel to Instagram…", { images: imageUrls.length });
        const result = await publisher.publishCarousel(imageUrls, caption);

        await savePostedTopic(planned.topic, planned.category, result.id);
        logger.info("Post published (Gemini carousel)", {
          instagramId: result.id,
          provider: result.provider,
          slides: imageUrls.length,
        });
        await maybePostInstagramStory(publisher, slotIndex, slot, planned, {
          mode: "story_still",
        });
        return;
      } catch (err) {
        const msg = String((err as Error)?.message ?? err);
        logger.error("Gemini image generation failed (no HTML diagram fallback).", {
          message: msg.slice(0, 800),
        });
        throw err;
      }
    } else {
      throw new Error(
        "GEMINI_API_KEY is required for feed carousel/single image runs. Set it in .env.agent (or env). The Puppeteer diagram HTML fallback has been removed."
      );
    }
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
  const reelRenderMode = resolveReelRendererMode();
  let geminiPrompts: string[] = [];

  if (reelRenderMode === "puppeteer") {
    logger.info("Reel renderer: puppeteer (HTML/CSS — deterministic layout; carousel/single unchanged)", {
      frames: htmlFrames.length,
    });
  } else {
    geminiPrompts = reelGeminiImagePrompts(plan);
    if (!skipCopyReview()) {
      geminiPrompts = await reviewReelGeminiPrompts(geminiPrompts);
      logger.info("Reel Gemini prompts: typo + layout QC pipeline", {
        frames: geminiPrompts.length,
      });
    }
  }

  const outDir = path.join(process.cwd(), "output");
  await fs.mkdir(outDir, { recursive: true });
  const outMp4 = path.join(
    outDir,
    `reel-${new Date().toISOString().slice(0, 10)}-slot-${slotIndex}.mp4`
  );

  let mp4: Buffer;

  if (
    reelRenderMode === "gemini" &&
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
          const { buffer: rawFrame } = await generateImage(
            appendReelAntiWireframeGuard(
              appendImagePromptGridGuard(geminiPrompts[i]!)
            ),
            {
              aspectRatio: "9:16",
            }
          );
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
    if (
      reelRenderMode === "gemini" &&
      isGeminiImageConfigured() &&
      geminiPrompts.length !== htmlFrames.length
    ) {
      logger.warn("Reel Gemini prompt count mismatch; using Puppeteer", {
        prompts: geminiPrompts.length,
        htmlFrames: htmlFrames.length,
      });
    }
    logger.info("Rendering reel MP4 (Puppeteer HTML + ffmpeg)…", {
      frames: htmlFrames.length,
      mode: reelRenderMode === "puppeteer" ? "puppeteer" : "fallback",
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

  const reelCopy = await proofreadReelPublishCopy({
    caption: plan.caption.trim(),
    firstComment: plan.firstComment?.trim() ?? "",
    topic: planned.topic,
  });
  const caption = sanitizeInstagramUserText(reelCopy.caption, "feed.reel.caption");
  const firstComment = reelCopy.firstComment?.trim()
    ? sanitizeInstagramUserText(reelCopy.firstComment, "feed.reel.firstComment")
    : "";

  const gate = await runPublishApprovalGate({
    contentKind: "reel",
    slotIndex,
    planned,
    caption,
    firstComment,
    assets: [{ filename: "preview-reel.mp4", buffer: mp4 }],
    wantedStorySidecar: wantsPostInstagramStory(),
  });
  if (gate === "abort" || gate === "deferred") {
    logger.info("Reel: publish not confirmed or deferred", { gate });
    return;
  }

  logger.info("Uploading reel video to R2…");
  const key = buildR2KeyReel(slotIndex);
  const videoUrl = await uploadFile(key, mp4, "video/mp4");

  logger.info("Publishing Reel to Instagram…");
  const result = await publisher.publishReel(videoUrl, caption);

  if (firstComment) {
    await publisher.postFirstComment(result.id, firstComment);
  }

  await savePostedTopic(planned.topic, planned.category, result.id);
  logger.info("Reel published", {
    instagramId: result.id,
    provider: result.provider,
    localMp4: outMp4,
  });
  await maybePostInstagramStory(publisher, slotIndex, slot, planned, {
    mode: "reel_video",
    videoUrl,
  });
}

run().catch((err) => {
  logger.error("Run failed", { message: String(err?.message ?? err) });
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});
