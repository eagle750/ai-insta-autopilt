/**
 * Downscale high-res Gemini output to exact Instagram dimensions with Lanczos3.
 * Reduces mosquito noise / softness from heavy JPEG and matches crisp feed previews.
 */
import sharp from "sharp";

const FEED = 1080;
const REEL_W = 1080;
const REEL_H = 1920;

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
