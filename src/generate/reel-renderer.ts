/**
 * Reel output: PNG frames → ffmpeg (xfade). Frames from Puppeteer HTML or external (e.g. Gemini) PNGs.
 */
import puppeteer from "puppeteer";
import { spawn } from "child_process";
import fs from "fs/promises";
import path from "path";
import { resolveReelRendererMode } from "../config";

const VIEW_W = 1080;
const VIEW_H = 1920;
const FONT_WAIT_MS = 1200;
const FADE_SEC = 0.5;

/** Seconds per still before crossfade (override with REEL_SEGMENT_SEC). Puppeteer HTML defaults a bit longer — dense text. */
export function resolveReelSegmentSec(): number {
  const raw = process.env.REEL_SEGMENT_SEC?.trim();
  if (raw) {
    const n = parseFloat(raw);
    if (Number.isFinite(n)) return Math.min(10, Math.max(1.5, n));
  }
  return resolveReelRendererMode() === "puppeteer" ? 4 : 3;
}

const SINGLE_FRAME_SEC = 5;

function runFfmpeg(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn("ffmpeg", args, {
      stdio: ["ignore", "pipe", "pipe"],
    });
    let err = "";
    child.stderr?.on("data", (c: Buffer) => {
      err += c.toString();
    });
    child.on("error", (e) => reject(e));
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(err.trim() || `ffmpeg exited with code ${code}`));
    });
  });
}

function buildXfadeFilter(n: number, segmentSec: number): string {
  if (n < 2) return "";
  const parts: string[] = [];
  let prev = "[0:v]";
  for (let i = 1; i < n; i++) {
    const offset = (segmentSec - FADE_SEC) * i;
    const out = i === n - 1 ? "[vout]" : `[vx${i}]`;
    parts.push(
      `${prev}[${i}:v]xfade=transition=fade:duration=${FADE_SEC}:offset=${offset.toFixed(2)}${out}`
    );
    prev = out;
  }
  return parts.join(";");
}

/**
 * Encode existing frame images (PNG or JPEG from Gemini/Puppeteer) into one MP4 with crossfades.
 */
export async function stitchReelFromPngPaths(
  pngPaths: string[],
  outputPath: string,
  segmentSec: number = resolveReelSegmentSec()
): Promise<Buffer> {
  const n = pngPaths.length;
  if (n === 0) {
    throw new Error("stitchReelFromPngPaths: no frame paths");
  }

  const absPaths = pngPaths.map((p) => path.resolve(p));

  if (n === 1) {
    await runFfmpeg([
      "-y",
      "-loop",
      "1",
      "-t",
      String(SINGLE_FRAME_SEC),
      "-i",
      absPaths[0]!,
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      "-vf",
      `scale=${VIEW_W}:${VIEW_H}`,
      outputPath,
    ]);
  } else {
    const args: string[] = ["-y"];
    for (const p of absPaths) {
      args.push("-loop", "1", "-t", String(segmentSec), "-i", p);
    }
    args.push(
      "-filter_complex",
      buildXfadeFilter(n, segmentSec),
      "-map",
      "[vout]",
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      "-r",
      "30",
      outputPath
    );
    await runFfmpeg(args);
  }

  return fs.readFile(outputPath);
}

async function captureHtmlFramesToPngFiles(
  frames: string[],
  tmpDir: string
): Promise<string[]> {
  const browser = await puppeteer.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  const paths: string[] = [];

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: VIEW_W, height: VIEW_H, deviceScaleFactor: 1 });

    for (let i = 0; i < frames.length; i++) {
      const fullHTML = `<!DOCTYPE html>
<html><head><meta charset="utf-8">
<style>
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
* { margin:0; padding:0; box-sizing:border-box; }
body { width:${VIEW_W}px; height:${VIEW_H}px; overflow:hidden; font-family:'Inter',system-ui,sans-serif; background:#FAFAF8; }
</style></head><body>${frames[i]}</body></html>`;
      await page.setContent(fullHTML, { waitUntil: "load" });
      await new Promise((r) => setTimeout(r, FONT_WAIT_MS));
      const fp = path.join(tmpDir, `frame-${String(i).padStart(3, "0")}.png`);
      await page.screenshot({ type: "png", path: fp });
      paths.push(fp);
    }

    await page.close();
  } finally {
    await browser.close();
  }

  return paths;
}

/**
 * Renders HTML fragments to PNGs, then encodes MP4 (Puppeteer fallback path).
 */
export async function renderReel(frames: string[], outputPath: string): Promise<Buffer> {
  if (frames.length === 0) {
    throw new Error("renderReel: no frames");
  }

  const tmpDir = path.join(process.cwd(), `tmp-reel-${Date.now()}`);
  await fs.mkdir(tmpDir, { recursive: true });

  try {
    const absPaths = await captureHtmlFramesToPngFiles(frames, tmpDir);
    if (absPaths.length !== frames.length) {
      throw new Error(`renderReel: expected ${frames.length} PNGs, got ${absPaths.length}`);
    }
    return await stitchReelFromPngPaths(absPaths, outputPath);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
}
