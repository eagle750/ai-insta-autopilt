/**
 * One Veo segment → MP4 file on disk (with optional trim).
 */
import fs from "fs/promises";
import path from "path";
import { spawn } from "child_process";
import { GoogleGenAI } from "@google/genai";
import type { Image } from "@google/genai";

const DEFAULT_MODEL = "veo-3.1-generate-preview";
const POLL_MS = 10_000;
const MAX_POLLS = 90;

function pickVeoDurationSeconds(target: number): number {
  const allowed = [4, 6, 8];
  for (const a of allowed) {
    if (a >= target) return a;
  }
  return 8;
}

function runFfmpeg(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn("ffmpeg", args, { stdio: ["ignore", "pipe", "pipe"] });
    let err = "";
    child.stderr?.on("data", (c: Buffer) => {
      err += c.toString();
    });
    child.on("error", (e) => reject(e));
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(err.trim() || `ffmpeg exited ${code}`));
    });
  });
}

/**
 * Take first `durationSeconds` of video, **drop Veo’s generative audio** (often noisy/garbled),
 * and mux a **silent stereo AAC** track so players and concat see a normal A/V file.
 */
export async function finalizeVideoWithSilentAac(
  inputPath: string,
  outputPath: string,
  durationSeconds: number
): Promise<void> {
  await runFfmpeg([
    "-y",
    "-i",
    path.resolve(inputPath),
    "-f",
    "lavfi",
    "-i",
    "anullsrc=channel_layout=stereo:sample_rate=48000",
    "-map",
    "0:v:0",
    "-map",
    "1:a:0",
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-c:a",
    "aac",
    "-b:a",
    "128k",
    "-t",
    String(durationSeconds),
    "-movflags",
    "+faststart",
    path.resolve(outputPath),
  ]);
}

async function loadOptionalAvatarImage(): Promise<Image | undefined> {
  const rel = process.env.AVATAR_IMAGE_PATH?.trim();
  if (!rel) return undefined;
  const abs = path.resolve(process.cwd(), rel);
  const buf = await fs.readFile(abs);
  const ext = path.extname(abs).toLowerCase();
  const mime =
    ext === ".png"
      ? "image/png"
      : ext === ".webp"
        ? "image/webp"
        : ext === ".jpg" || ext === ".jpeg"
          ? "image/jpeg"
          : "image/png";
  return { imageBytes: buf.toString("base64"), mimeType: mime };
}

export type GenerateSegmentOptions = {
  prompt: string;
  negativePrompt: string;
  targetSeconds: number;
  outPath: string;
  model?: string;
};

/** Generates one clip; returns final file path. */
export async function generateVeoSegmentToFile(opts: GenerateSegmentOptions): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set");

  const model = opts.model?.trim() || process.env.GEMINI_VIDEO_MODEL?.trim() || DEFAULT_MODEL;
  const avatarImage = await loadOptionalAvatarImage();
  const targetSec = opts.targetSeconds;
  const veoDuration = avatarImage
    ? Math.max(pickVeoDurationSeconds(targetSec), 8)
    : pickVeoDurationSeconds(targetSec);

  const ai = new GoogleGenAI({ apiKey });

  /** Gemini consumer API does not support generateAudio; we always remux (silent AAC or keep track). */
  const wantVeoAudio = ["1", "true", "yes"].includes(
    process.env.VEO_GENERATE_AUDIO?.trim().toLowerCase() ?? ""
  );

  let operation = await ai.models.generateVideos({
    model,
    prompt: opts.prompt,
    ...(avatarImage ? { image: avatarImage } : {}),
    config: {
      aspectRatio: "9:16",
      numberOfVideos: 1,
      durationSeconds: veoDuration,
      resolution: "720p",
      negativePrompt: opts.negativePrompt,
      ...(process.env.SAMPLE_VIDEO_PERSON_GEN?.trim()
        ? { personGeneration: process.env.SAMPLE_VIDEO_PERSON_GEN.trim() }
        : {}),
    },
  });

  let polls = 0;
  while (!operation.done) {
    if (polls++ >= MAX_POLLS) {
      throw new Error("Veo operation timed out");
    }
    await new Promise((r) => setTimeout(r, POLL_MS));
    operation = await ai.operations.getVideosOperation({ operation });
  }

  if (operation.error) {
    throw new Error(`Veo failed: ${JSON.stringify(operation.error)}`);
  }

  const video = operation.response?.generatedVideos?.[0]?.video;
  if (!video) {
    throw new Error("No video in Veo response");
  }

  await fs.mkdir(path.dirname(opts.outPath), { recursive: true });
  const tempDl = `${opts.outPath}.veo-download.tmp.mp4`;
  await ai.files.download({ file: video, downloadPath: tempDl });

  try {
    if (wantVeoAudio) {
      // Keep Veo audio: trim only video+audio together
      await runFfmpeg([
        "-y",
        "-i",
        tempDl,
        "-t",
        String(targetSec),
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        "-c:a",
        "aac",
        "-b:a",
        "192k",
        "-movflags",
        "+faststart",
        opts.outPath,
      ]);
    } else {
      await finalizeVideoWithSilentAac(tempDl, opts.outPath, targetSec);
    }
  } finally {
    await fs.unlink(tempDl).catch(() => {});
  }

  return opts.outPath;
}

export async function ffmpegConcatVideos(
  segmentPaths: string[],
  outputPath: string
): Promise<void> {
  if (segmentPaths.length === 0) throw new Error("No segments to concat");
  await fs.mkdir(path.dirname(outputPath), { recursive: true });

  const args: string[] = ["-y"];
  for (const p of segmentPaths) {
    args.push("-i", path.resolve(p));
  }
  const n = segmentPaths.length;
  const parts = segmentPaths.map((_, i) => `[${i}:v][${i}:a]`).join("");
  args.push(
    "-filter_complex",
    `${parts}concat=n=${n}:v=1:a=1[outv][outa]`,
    "-map",
    "[outv]",
    "-map",
    "[outa]",
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-c:a",
    "aac",
    "-b:a",
    "128k",
    "-movflags",
    "+faststart",
    path.resolve(outputPath)
  );
  await runFfmpeg(args);
}
