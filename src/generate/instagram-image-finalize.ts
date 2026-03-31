/**
 * Downscale high-res Gemini output to exact Instagram dimensions with Lanczos3.
 * Reduces mosquito noise / softness from heavy JPEG and matches crisp feed previews.
 */
import sharp from "sharp";

const FEED = 1080;
const REEL_W = 1080;
const REEL_H = 1920;
/** Late.dev / Zernio image stories: 3:4 portrait within allowed 0.75–1.91 ratio (1080×1440). Full-bleed 9:16 is rejected for some API paths. */
const STORY_W = 1080;
const STORY_H = 1440;

/** Square feed post — exact 1080×1080 PNG (lossless upload to R2). */
export async function finalizeSquareFeedImage(buf: Buffer): Promise<Buffer> {
  return sharp(buf)
    .rotate()
    .resize(FEED, FEED, {
      fit: "cover",
      position: "centre",
      kernel: sharp.kernel.lanczos3,
    })
    .sharpen({ sigma: 0.6, m1: 1, m2: 2 })
    .png({ compressionLevel: 9, adaptiveFiltering: true })
    .toBuffer();
}

/** Reel still — exact 9:16 for ffmpeg inputs. */
export async function finalizeReelStill(buf: Buffer): Promise<Buffer> {
  return sharp(buf)
    .rotate()
    .resize(REEL_W, REEL_H, {
      fit: "cover",
      position: "centre",
      kernel: sharp.kernel.lanczos3,
    })
    .sharpen({ sigma: 0.5, m1: 1, m2: 2 })
    .png({ compressionLevel: 9 })
    .toBuffer();
}

/** Single-image post as 1080×1920 (9:16) — same pixels as reel frames; works for portrait feed / Reels-style stills. */
export async function finalizeVertical916FeedImage(buf: Buffer): Promise<Buffer> {
  return finalizeReelStill(buf);
}

/**
 * Story still — exact 1080×1440 (3:4), **full bleed** (no letterboxing).
 *
 * `fit: "cover"` + `position: "bottom"` (south): when the source is taller than 3:4, we crop from the
 * **top** and keep the **bottom** — the footer card usually survives. `centre` cropped both ends and
 * often clipped the last rounded card.
 */
export async function finalizeStoryPortraitImage(buf: Buffer): Promise<Buffer> {
  return sharp(buf)
    .rotate()
    .resize(STORY_W, STORY_H, {
      fit: "cover",
      position: "bottom",
      kernel: sharp.kernel.lanczos3,
    })
    .sharpen({ sigma: 0.5, m1: 1, m2: 2 })
    .png({ compressionLevel: 9 })
    .toBuffer();
}
