/**
 * Upload + publish a deferred approval bundle (see pre-publish-approval.ts).
 */
import fs from "fs/promises";
import path from "path";
import { uploadFile } from "./uploader";
import { getPublishProvider } from "./instagram";
import { initTopicHistory, savePostedTopic } from "../storage/topic-history";
import {
  buildR2KeyCarousel,
  buildR2KeyFeedDiagram,
  buildR2KeyReel,
  buildR2KeyStory,
} from "./r2-keys";
import type { PendingManifestV1 } from "./pre-publish-approval";
import { logger } from "../utils/logger";

function assertSafePendingDir(dir: string): string {
  const resolved = path.resolve(dir);
  const pendingRoot = path.resolve(process.cwd(), "output", "pending-publish");
  if (!resolved.startsWith(pendingRoot + path.sep) && resolved !== pendingRoot) {
    throw new Error(`Refusing to use path outside output/pending-publish: ${dir}`);
  }
  return resolved;
}

export async function executePendingPublish(manifestDir: string): Promise<void> {
  const dir = assertSafePendingDir(manifestDir);
  const manifestPath = path.join(dir, "manifest.json");
  const raw = JSON.parse(await fs.readFile(manifestPath, "utf8")) as PendingManifestV1;
  if (raw.version !== 1) {
    throw new Error(`Unsupported manifest version: ${(raw as { version?: number }).version}`);
  }

  await initTopicHistory();
  const publisher = getPublishProvider();
  const slotIndex = raw.slotIndex;

  if (raw.contentKind === "single_image") {
    if (raw.assetFiles.length !== 1) {
      throw new Error("single_image expects exactly one asset file");
    }
    const buf = await fs.readFile(path.join(dir, raw.assetFiles[0]!));
    const key = buildR2KeyFeedDiagram(slotIndex);
    const url = await uploadFile(key, buf, "image/png");
    const result = await publisher.publishSingleImage(url, raw.caption);
    await savePostedTopic(raw.planned.topic, raw.planned.category, result.id);
    logger.info("Pending single image published", { instagramId: result.id });
    if (raw.wantedStorySidecar) {
      logger.warn(
        "[publish:pending] POST_INSTAGRAM_STORY was set at defer time — story sidecar was not auto-posted; enable interactive approval or post story manually."
      );
    }
    return;
  }

  if (raw.contentKind === "carousel") {
    const urls: string[] = [];
    for (let i = 0; i < raw.assetFiles.length; i++) {
      const buf = await fs.readFile(path.join(dir, raw.assetFiles[i]!));
      const key = buildR2KeyCarousel(slotIndex, i);
      urls.push(await uploadFile(key, buf, "image/png"));
    }
    const result = await publisher.publishCarousel(urls, raw.caption);
    await savePostedTopic(raw.planned.topic, raw.planned.category, result.id);
    logger.info("Pending carousel published", { instagramId: result.id, slides: urls.length });
    if (raw.wantedStorySidecar) {
      logger.warn("[publish:pending] Story sidecar skipped — see docs / use interactive approval.");
    }
    return;
  }

  if (raw.contentKind === "reel") {
    if (raw.assetFiles.length !== 1) {
      throw new Error("reel expects one mp4 asset");
    }
    const buf = await fs.readFile(path.join(dir, raw.assetFiles[0]!));
    const key = buildR2KeyReel(slotIndex);
    const url = await uploadFile(key, buf, "video/mp4");
    const result = await publisher.publishReel(url, raw.caption);
    if (raw.firstComment?.trim()) {
      await publisher.postFirstComment(result.id, raw.firstComment.trim());
    }
    await savePostedTopic(raw.planned.topic, raw.planned.category, result.id);
    logger.info("Pending reel published", { instagramId: result.id });
    if (raw.wantedStorySidecar) {
      try {
        await publisher.publishStory(url, "video");
        logger.info("Story (reel video) published after deferred reel");
      } catch (e) {
        logger.warn("Could not publish story video after reel", {
          message: String((e as Error)?.message ?? e),
        });
      }
    }
    return;
  }

  if (raw.contentKind === "story_only") {
    if (raw.assetFiles.length !== 1) {
      throw new Error("story_only expects one image asset");
    }
    const buf = await fs.readFile(path.join(dir, raw.assetFiles[0]!));
    const key = buildR2KeyStory(slotIndex);
    const url = await uploadFile(key, buf, "image/png");
    const result = await publisher.publishStory(url, "image");
    await savePostedTopic(raw.planned.topic, raw.planned.category, result.id);
    logger.info("Pending story-only published", { instagramStoryId: result.id });
    return;
  }

  throw new Error(`Unknown contentKind: ${(raw as PendingManifestV1).contentKind}`);
}

export async function resolveLatestPendingDir(): Promise<string> {
  const latestPath = path.join(process.cwd(), "output", "pending-publish", "LATEST");
  const dir = (await fs.readFile(latestPath, "utf8")).trim();
  if (!dir) throw new Error("LATEST file is empty");
  return assertSafePendingDir(dir);
}
